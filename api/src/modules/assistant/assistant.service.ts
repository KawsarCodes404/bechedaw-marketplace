import { GoogleGenAI } from '@google/genai';
import { getGeminiKey } from '../../config/env.js';
import catalogRepository from '../catalog/catalog.repository.js';
import type { AssistantResponse, ChatMessage } from './assistant.model.js';
import { FAQ_ENTRIES, findMatchingFaqs } from './faq.js';

const stopWords = new Set([
  'i','a','an','the','for','in','under','need','want','used','pre','owned','please','find','me','show',
  'what','is','how','to','and','of','with','bdt','below','than','less','budget','do','can','you',
  'are','some','any','my','looking','around','something','cheaper','more','new','like','refurbished',
  'taka','within','up','at','most','have','there','this','that',
]);

const cities: Record<string, string> = {
  dhaka: 'Dhaka', 'ঢাকা': 'Dhaka', chattogram: 'Chattogram', chittagong: 'Chattogram',
  sylhet: 'Sylhet', rajshahi: 'Rajshahi', khulna: 'Khulna', barisal: 'Barisal',
  rangpur: 'Rangpur', mymensingh: 'Mymensingh',
};

function normalize(text: string) {
  return text.toLowerCase().replace(/[০-৯]/g, (c) => String('০১২৩৪৫৬৭৮৯'.indexOf(c)));
}

export function listPublicFaqs() {
  return FAQ_ENTRIES.map(({ id, question, answer }) => ({ id, question, answer }));
}

export function parseShoppingQuery(message: string, history: ChatMessage[] = []) {
  const latest = normalize(message);
  const previous = history.filter((m) => m.role === 'user').at(-1)?.text || '';
  const budgetPattern = /(?:under|below|less than|budget(?: of)?|within|up to)\s*(?:৳|bdt|tk)?\s*([\d,]+)/i;
  const words = (s: string) => s.match(/[\p{L}\p{N}]+/gu) || [];
  const latestWords = words(latest);
  const meaningful = (tokens: string[]) => tokens.filter((w) => w.length > 2 && !stopWords.has(w) && !/^\d+$/.test(w) && !cities[w]);
  const context = meaningful(latestWords).length === 0 && previous ? normalize(previous) : '';
  const tokens = words(context + ' ' + latest);
  const location = [...latestWords, ...tokens].map((w) => cities[w]).find(Boolean);
  const budget = latest.match(budgetPattern) || context.match(budgetPattern);
  const max = budget ? Number(budget[1].replace(/,/g, '')) : undefined;
  const terms = [...new Set(meaningful(tokens))].slice(0, 8);
  return { terms, location, max };
}

export async function askAssistant(message: string, history: ChatMessage[]): Promise<AssistantResponse> {
  const faqs = findMatchingFaqs(message);
  const isPolicyQuestion = /^(how|what|when|why|can|where|do|does|is|are|will|should)\b/i.test(message.trim());
  if (faqs.length && isPolicyQuestion) {
    return { answer: faqs[0].answer, listings: [], mode: 'faq', faqIds: [faqs[0].id] };
  }
  const { terms, location, max } = parseShoppingQuery(message, history);
  const categories = await catalogRepository.getCategories();
  const categoryTerms = new Map(categories.map((c) => [String(c.name).toLowerCase(), String(c._id)]));
  const category = terms.map((t) => categoryTerms.get(t)).find(Boolean);
  const queries = terms.filter((t) => !categoryTerms.has(t));
  const results = await Promise.all(
    (queries.length ? queries : category ? [''] : []).map((q) =>
      catalogRepository.listCatalog({ q: q || undefined, category, location, max, page: 1, limit: 30 })
    )
  );
  const unique = new Map(results.flatMap((r) => r.items).map((item) => [item._id, item]));
  const ranked = [...unique.values()]
    .map((item) => ({
      item,
      score: queries.reduce((n, term) => n + ((item.title + ' ' + item.description).toLowerCase().includes(term) ? 1 : 0), 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.item);

  const fallback = ranked.length
    ? 'Here are matching listings from the current catalog.'
    : 'I couldn’t find a matching listing. Try a product name, category, location or price limit.';
  const { gemini_api_key: apiKey, gemini_model: model } = getGeminiKey();
  if (!apiKey) return { answer: fallback, listings: ranked, mode: 'catalog' };
  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: model || 'gemini-3.5-flash-lite',
      contents: JSON.stringify({
        conversation: history.slice(-6),
        question: message,
        availableListings: ranked.map(({ _id, title, price, condition, location, description }) => ({
          _id,
          title,
          price,
          condition,
          location,
          description,
        })),
      }),
      config: {
        systemInstruction:
          'You are Bechedaw Assistant, a concise shopping guide for a pre-owned marketplace in Bangladesh. Recommend only the supplied listings and use their exact prices in BDT. Never invent listings, availability, or platform policies. If no listings match, say so. Keep answers short.',
      },
    });
    return { answer: response.text || fallback, listings: ranked, mode: 'gemini' };
  } catch {
    console.warn('Gemini request failed; returning catalog results.');
    return { answer: fallback, listings: ranked, mode: 'catalog-fallback' };
  }
}

export default {
  listPublicFaqs,
  parseShoppingQuery,
  askAssistant,
};
