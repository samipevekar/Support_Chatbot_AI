import type { Request, Response } from "express";
import { z } from "zod";
import {
  streamText,
  convertToModelMessages,
  isStepCount,
  pipeUIMessageStreamToResponse,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { ai } from "../ai/model.js";
import { classifyIntent, type Intent } from "../ai/classifier.js";
import { toolsForIntent } from "../ai/tools/index.js";
import { SUPPORT_INSTRUCTIONS } from "../ai/prompts/support.prompt.js";

const REPLY_MODEL = "cheap"; // swap to 'smart' later; it's one word
const MAX_STEPS = 4;

const bodySchema = z.object({
  messages: z
    .array(
      z.object({
        id: z.string(),
        role: z.enum(["user", "assistant", "system"]),
        parts: z.array(z.any()),
      }),
    )
    .min(1)
    .max(100),
});

function lastUserText(messages: UIMessage[]): string {
  const last = [...messages].reverse().find((m) => m.role === "user");
  return (
    last?.parts.flatMap((p) => (p.type === "text" ? [p.text] : [])).join(" ") ??
    ""
  );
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
  const messages = req.body.messages as UIMessage[];

  try {
    // 1) classify; a classifier failure must not break the chat
    let intent: Intent = "other";
    try {
      intent = await classifyIntent(lastUserText(messages));
    } catch (e) {
      console.error("[classifier failed]", e);
    }
    console.log(`[chat] user=${userId} intent=${intent}`);

    // 2) stream the reply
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
      },
    });

    // 3) pipe to the client
    pipeUIMessageStreamToResponse({
      response: res,
      stream: toUIMessageStream({ stream: result.stream }),
    });

  } catch (e) {
    console.error("[chat error]", e);
    if (!res.headersSent)
      res.status(500).json({ error: "Something went wrong" });
  }
}
