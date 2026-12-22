import { Router } from 'express';
import { chatRouter } from './chat.routes.js';
import { requireUser } from '../middleware/auth.middleware.js';
import { chatsRouter } from './chats.routes.js';
import { chatLimiter } from '../middleware/rateLimit.middleware.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// ...
apiRouter.use('/chat', requireUser, chatRouter);
apiRouter.use('/chats', requireUser, chatLimiter, chatsRouter);