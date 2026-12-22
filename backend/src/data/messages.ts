import type { UIMessage } from 'ai';
import { prisma } from '../config/db.js';
import type { Prisma } from '../generated/prisma/client.js';

export function toUIMessage(m: { id: string; role: string; parts: unknown }): UIMessage {
  return {
    id: m.id,
    role: m.role as UIMessage['role'],
    parts: m.parts as UIMessage['parts'],
  };
}

export async function getHistory(chatId: string): Promise<UIMessage[]> {
  const rows = await prisma.message.findMany({
    where: { chatId },
    orderBy: { position: 'asc' },
  });
  return rows.map(toUIMessage);
}

// replace-all: simple and keeps the order correct
export async function saveMessages(chatId: string, messages: UIMessage[]) {
  await prisma.$transaction([
    prisma.message.deleteMany({ where: { chatId } }),
    prisma.message.createMany({
      data: messages.map((m, i) => ({
        id: m.id,
        chatId,
        position: i,
        role: m.role,
        parts: JSON.parse(JSON.stringify(m.parts)) as Prisma.InputJsonValue,
      })),
    }),
    prisma.chat.update({ where: { id: chatId }, data: { updatedAt: new Date() } }),
  ]);
}