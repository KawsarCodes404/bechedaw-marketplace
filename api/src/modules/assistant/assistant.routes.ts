import { Router } from 'express';
import assistantController from './assistant.controller.js';

export const assistantRouter = Router();
assistantRouter.get('/faqs', assistantController.getFaqs);
assistantRouter.post('/assistant', assistantController.postAssistant);
