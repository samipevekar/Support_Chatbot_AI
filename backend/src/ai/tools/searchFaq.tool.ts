import { tool } from 'ai';
import { z } from 'zod';
import { searchFaqIndex } from '../embeddings.js';

export const searchFaq = tool({
  description:
    'Search the store FAQ for policies and how-to information: returns and refunds, delivery times, payment methods, cancellation, shipping, support hours. Use for general questions, not for the status of a specific order.',
  inputSchema: z.object({
    query: z.string().describe('What the customer wants to know, as a short question in English'),
  }),
  execute: async ({ query }) => {
    try {
      const results = await searchFaqIndex(query);

      const summary =
        results.map(r => `${r.item.id}:${r.score.toFixed(2)}`).join(', ') || 'no match';
      console.log(`[tool] searchFaq "${query}" -> ${summary}`);

      if (results.length === 0) return { found: false };

      return {
        found: true,
        entries: results.map(r => ({ question: r.item.question, answer: r.item.answer })),
      };
    } catch (e) {
      console.error('[tool error] searchFaq:', e);
      return { error: 'FAQ service is temporarily unavailable.' };
    }
  },
});