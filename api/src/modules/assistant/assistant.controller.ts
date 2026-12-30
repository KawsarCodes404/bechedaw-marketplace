import type { Request, Response } from 'express';
import assistantService from './assistant.service.js';

const getFaqs = (_req: Request, res: Response) => {
  res.json(assistantService.listPublicFaqs());
};

const postAssistant = async (req: Request, res: Response) => {
  const { message, history } = req.body || {};
  if (typeof message !== 'string' || !message.trim() || message.length > 1000) {
    res.status(400).json({ message: 'Enter a message of up to 1000 characters.' });
    return;
  }
  const safeHistory = Array.isArray(history)
    ? history
        .filter((x) => x && typeof x.role === 'string' && typeof x.text === 'string')
        .slice(-6)
        .map((x) => ({ role: x.role.slice(0, 20), text: x.text.slice(0, 1000) }))
    : [];
  try {
    res.json(await assistantService.askAssistant(message.trim(), safeHistory));
  } catch {
    res.status(503).json({ message: 'The assistant is unavailable right now. Please try again.' });
  }
};

export default {
  getFaqs,
  postAssistant,
};
