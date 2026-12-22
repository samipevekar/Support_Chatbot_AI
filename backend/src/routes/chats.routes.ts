import { Router } from 'express';
import { listChats, createChat, getChat } from '../controller/chats.controller';

export const chatsRouter = Router();

chatsRouter.get('/', listChats);
chatsRouter.post('/', createChat);
chatsRouter.get('/:id', getChat);