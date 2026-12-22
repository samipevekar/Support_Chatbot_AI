import type { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { toUIMessage } from '../data/messages.js';

export async function listChats(req: Request, res: Response) {
  const chats = await prisma.chat.findMany({
    where: { userId: req.userId! },
    orderBy: { updatedAt: 'desc' },
    select: { id: true, title: true, updatedAt: true },
    take: 50,
  });
  res.json({ chats });
}

export async function createChat(req: Request, res: Response) {
  const chat = await prisma.chat.create({
    data: { userId: req.userId! },
    select: { id: true, title: true },
  });
  res.status(201).json(chat);
}

export async function getChat(req: Request, res: Response) {
  const chat = await prisma.chat.findFirst({
    where: { id: String(req.params.id), userId: req.userId! },
    include: { messages: { orderBy: { position: 'asc' } } },
  });

  if (!chat) {
    res.status(404).json({ error: 'Chat not found' });
    return;
  }

  res.json({ id: chat.id, title: chat.title, messages: chat.messages.map(toUIMessage) });
}