import type { Request, Response, NextFunction } from 'express';

const VALID_USERS = ['u1', 'u2']; // fake login; real auth comes later

export function requireUser(req: Request, res: Response, next: NextFunction) {
  const userId = req.header('x-user-id');

  if (!userId || !VALID_USERS.includes(userId)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  req.userId = userId;
  next();
}