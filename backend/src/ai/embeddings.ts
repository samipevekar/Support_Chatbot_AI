import { embed, embedMany, cosineSimilarity } from 'ai';
import { google } from '@ai-sdk/google';
import { faq, type FaqEntry } from '../data/faq.js';

const embeddingModel = google.embeddingModel('gemini-embedding-001');

export const MIN_SCORE = 0.58; // starting guess; we tune it with tests
const TOP_K = 3;

let index: { item: FaqEntry; vector: number[] }[] = [];

// run once at startup
export async function buildFaqIndex() {
  const { embeddings } = await embedMany({
    model: embeddingModel,
    values: faq.map(f => f.question),
  });
  index = faq.map((item, i) => ({ item, vector: embeddings[i] }));
  console.log(`[faq] indexed ${index.length} entries`);
}

export async function searchFaqIndex(query: string) {
  if (index.length === 0) throw new Error('FAQ index is not built');

  const { embedding } = await embed({ model: embeddingModel, value: query });

  return index
    .map(({ item, vector }) => ({ item, score: cosineSimilarity(embedding, vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, TOP_K)
    .filter(r => r.score >= MIN_SCORE);
}