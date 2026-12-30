import { Router } from 'express';
import { askAssistant } from './service.js';
import { FAQ_ENTRIES } from './faq.js';
export const assistantRouter = Router();
assistantRouter.get('/faqs', (_req, res) => res.json(FAQ_ENTRIES.map(({ id, question, answer }) => ({ id, question, answer }))));
assistantRouter.post('/assistant', async (req, res) => {
  const { message, history } = req.body || {};
  if (typeof message !== 'string' || !message.trim() || message.length > 1000) {
    res.status(400).json({ message: 'Enter a message of up to 1000 characters.' }); return;
  }
  const safeHistory = Array.isArray(history) ? history.filter(x => x && typeof x.role === 'string' && typeof x.text === 'string').slice(-6).map(x => ({ role: x.role.slice(0, 20), text: x.text.slice(0, 1000) })) : [];
  try { res.json(await askAssistant(message.trim(), safeHistory)); }
  catch { res.status(503).json({ message: 'The assistant is unavailable right now. Please try again.' }); }
});
