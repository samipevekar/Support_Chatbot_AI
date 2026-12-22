import type { Request, Response } from "express";
import { z } from "zod";
import {
  streamText,
  convertToModelMessages,
  isStepCount,
  generateId,
  pipeUIMessageStreamToResponse,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { prisma } from "../config/db.js";
import { ai } from "../ai/model.js";
import { classifyIntent, type Intent } from "../ai/classifier.js";
import { toolsForIntent } from "../ai/tools/index.js";
import { SUPPORT_INSTRUCTIONS } from "../ai/prompts/support.prompt.js";
import { getHistory, saveMessages } from "../data/messages.js";
import {
  DAILY_MESSAGE_LIMIT,
  MAX_OUTPUT_TOKENS,
  REPLY_TIMEOUT_MS,
} from "../config/limits.js";

const REPLY_MODEL = "cheap";
const MAX_STEPS = 4;
const MAX_CHARS = 4000;

// the browser sends only the chat id and the NEW message
const bodySchema = z.object({
  id: z.string().min(1),
  message: z.object({
    role: z.literal("user"),
    parts: z.array(z.any()).min(1),
  }),
});

// accept text only; ignore anything else the client put in parts
function extractText(parts: unknown[]): string {
  return parts
    .flatMap((p) => {
      const part = p as { type?: string; text?: unknown };
      return part.type === "text" && typeof part.text === "string"
        ? [part.text]
        : [];
    })
    .join("\n")
    .trim();
}

export async function postChat(req: Request, res: Response) {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid request", issues: parsed.error.issues });
    return;
  }

  const userId = req.userId!;
  const { id: chatId, message } = parsed.data;

  const text = extractText(message.parts);
  if (!text || text.length > MAX_CHARS) {
    res
      .status(400)
      .json({ error: `Message must be 1-${MAX_CHARS} characters of text` });
    return;
  }

  try {
    // 1) the chat must exist AND belong to this user
    const chat = await prisma.chat.findFirst({
      where: { id: chatId, userId },
      select: { id: true, title: true },
    });
    if (!chat) {
      res.status(404).json({ error: "Chat not found" });
      return;
    }

    // check and count today's usage:
    const day = new Date().toISOString().slice(0, 10);

    const used = await prisma.usage.findUnique({
      where: { userId_day: { userId, day } },
    });
    if ((used?.messages ?? 0) >= DAILY_MESSAGE_LIMIT) {
      res
        .status(429)
        .json({ error: "Daily message limit reached. Try again tomorrow." });
      return;
    }

    await prisma.usage.upsert({
      where: { userId_day: { userId, day } },
      create: { userId, day, messages: 1 },
      update: { messages: { increment: 1 } },
    });

    // 2) history comes from the DB, never from the browser
    const history = await getHistory(chatId);
    const userMessage: UIMessage = {
      id: generateId(), // server-made id, the client's id is ignored
      role: "user",
      parts: [{ type: "text", text }],
    };
    const messages = [...history, userMessage];

    // 3) save the user message right away, so it survives a failed reply
    await saveMessages(chatId, messages);
    if (chat.title === "New chat") {
      await prisma.chat.update({
        where: { id: chatId },
        data: { title: text.slice(0, 40) },
      });
    }

    // 4) classify (fail soft)
    let intent: Intent = "other";
    try {
      intent = await classifyIntent(text);
    } catch (e) {
      console.error("[classifier failed]", e);
    }
    console.log(
      `[chat] user=${userId} chat=${chatId} intent=${intent} history=${history.length}`,
    );

    // 5) stream the reply
    const result = streamText({
      model: ai.languageModel(REPLY_MODEL),
      instructions: SUPPORT_INSTRUCTIONS,
      messages: await convertToModelMessages(messages),
      tools: toolsForIntent(intent, userId),
      stopWhen: isStepCount(MAX_STEPS),
      onFinish({ finishReason, steps, totalUsage }) {
        const toolNames =
          steps.flatMap((s) => s.toolCalls.map((c) => c.toolName)).join(",") ||
          "-";
        console.log(
          `[chat] done: finish=${finishReason} steps=${steps.length} tools=${toolNames} tokens=${totalUsage.totalTokens}`,
        );
        prisma.usage.update({
            where: { userId_day: { userId, day } },
            data: { tokens: { increment: totalUsage.totalTokens ?? 0 } },
          })
          .catch((e) => console.error("[usage failed]", e));
      },
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      abortSignal: AbortSignal.timeout(REPLY_TIMEOUT_MS),
    });

    // 6) pipe to the client and save the full conversation when the stream ends
    pipeUIMessageStreamToResponse({
      response: res,
      stream: toUIMessageStream({
        stream: result.stream,
        originalMessages: messages,
        generateMessageId: generateId, // <-- add: server-made id for the reply
        onEnd: ({ messages: finalMessages }) => {
          console.log(
            "[debug] onEnd",
            finalMessages.map((m) => `${m.role}:${m.id}`).join(" | "),
          ); // temporary
          saveMessages(chatId, finalMessages)
            .then(() =>
              console.log(`[chat] saved ${finalMessages.length} messages`),
            )
            .catch((e) => console.error("[save failed]", e));
        },
      }),
    });
  } catch (e) {
    console.error("[chat error]", e);
    if (!res.headersSent)
      res.status(500).json({ error: "Something went wrong" });
  }
}
