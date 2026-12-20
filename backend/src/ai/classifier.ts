import { generateText, Output } from "ai";
import { ai } from "./model.js";

export const INTENTS = [
  "order_status",
  "refund",
  "product_question",
  "complaint",
  "other",
] as const;

export type Intent = (typeof INTENTS)[number];

export async function classifyIntent(message: string): Promise<Intent> {
  const { output } = await generateText({
    model: ai.languageModel("cheap"),
    instructions: `
        You classify customer support messages for an online store.
        Labels:
            - order_status: asks where an order is, tracking, delivery time
            - refund: wants money back, a return, or to cancel an order
            - product_question: asks about a product, size, stock, or features
            - complaint: unhappy about service or quality, with no clear request
            - other: greetings, off-topic, anything else
        Pick exactly one label.
    `,
    output: Output.choice({ options: [...INTENTS] }),
    prompt: message,
    temperature: 0, // same input should give the same label
  });

  return output;
}

