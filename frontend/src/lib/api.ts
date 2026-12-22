import type { UIMessage } from 'ai';
import { API_URL } from './config';

export type ChatSummary = { id: string; title: string; updatedAt: string };

async function request<T>(userId: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
  });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json() as Promise<T>;
}

export const listChats = (userId: string) =>
  request<{ chats: ChatSummary[] }>(userId, '/chats').then(r => r.chats);

export const createChat = (userId: string) =>
  request<{ id: string; title: string }>(userId, '/chats', { method: 'POST' });

export const getChat = (userId: string, chatId: string) =>
  request<{ id: string; title: string; messages: UIMessage[] }>(userId, `/chats/${chatId}`);