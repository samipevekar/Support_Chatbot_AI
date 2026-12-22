import rateLimit from 'express-rate-limit';

// runs after requireUser, so req.userId is always set
export const chatLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20, // 20 chat requests per minute per user
  keyGenerator: req => req.userId!,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many messages. Please wait a minute.' },
});