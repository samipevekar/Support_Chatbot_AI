import { Router } from 'express';
import { postChat } from '../controller/chat.controller';

export const chatRouter = Router();

chatRouter.post('/', postChat);