import test from 'node:test';
import assert from 'node:assert/strict';
import { findMatchingFaqs } from '../src/modules/assistant/faq.js';
import { parseShoppingQuery, askAssistant } from '../src/modules/assistant/assistant.service.js';
test('matches marketplace FAQs', () => {
  assert.equal(findMatchingFaqs('How do I sell?')[0]?.id,'sell');
  assert.equal(findMatchingFaqs('When can I leave a review?')[0]?.id,'reviews');
});
test('extracts budget and city from a shopping request', () => {
  const query = parseShoppingQuery('Headphones under 5,000 in Dhaka');
  assert.equal(query.max,5000);
  assert.equal(query.location,'Dhaka');
  assert.ok(query.terms.includes('headphones'));
});
test('uses the previous request for a budget follow-up', () => {
  const query = parseShoppingQuery('Under ৩,০০০',[{role:'user',text:'Headphones in Dhaka'}]);
  assert.equal(query.max,3000);
  assert.equal(query.location,'Dhaka');
  assert.ok(query.terms.includes('headphones'));
});
test('FAQ answers do not require a Gemini call', async () => {
  const result = await askAssistant('How do I sell?',[]);
  assert.equal(result.mode,'faq');
  assert.match(result.answer,/seller/i);
});
