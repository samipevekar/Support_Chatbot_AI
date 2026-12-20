import { env } from './config/env.js';
import { createApp } from './app.js';
import { buildFaqIndex } from './ai/embeddings.js';

async function main() {
  await buildFaqIndex(); // fail at startup, not on the first user's request

  createApp().listen(env.PORT, () => {
    console.log(`API running on http://localhost:${env.PORT}`);
  });
}

main().catch(e => {
  console.error('[startup failed]', e);
  process.exit(1);
});