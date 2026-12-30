import type { Listing } from '../catalog/catalog.model.js';

export type ChatMessage = {
  role: string;
  text: string;
};

export type AssistantResponse = {
  answer: string;
  listings: Listing[];
  mode: 'faq' | 'catalog' | 'gemini' | 'catalog-fallback';
  faqIds?: string[];
};
