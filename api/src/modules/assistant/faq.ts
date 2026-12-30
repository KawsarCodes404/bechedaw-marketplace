export type FaqEntry = { id: string; question: string; answer: string; keywords: string[] };

// Answers follow the assignment's marketplace workflow. Preview-only features
// are described as intended flows until the corresponding services exist.
export const FAQ_ENTRIES: FaqEntry[] = [
  { id: 'sell', question: 'How do I become a seller?', answer: 'Choose Sell during registration or apply from Become a seller. An admin reviews the application before you can create listings.', keywords: ['how do i sell','become a seller','seller application','apply to sell','start selling','seller approval'] },
  { id: 'listing', question: 'How do I publish a listing?', answer: 'An approved seller submits a title, description, photos, price, category, condition and location. The listing becomes public after admin approval.', keywords: ['publish listing','create listing','create a listing','list an item','listing approval','post a listing'] },
  { id: 'buy', question: 'How does buying work?', answer: 'Browse listings, open an item and choose Buy now. Confirm your delivery details at checkout. The intended flow marks the order paid after payment verification, then the seller ships it.', keywords: ['how do i buy','how to buy','buying process','checkout','purchase an item'] },
  { id: 'payments', question: 'How are payments handled?', answer: 'The assignment uses SSLCommerz or Stripe for online payment in BDT. A payment should only be marked paid after the gateway response is verified. Payment is currently a preview in this project.', keywords: ['payment','payments','pay','sslcommerz','stripe','credit card','payment method'] },
  { id: 'delivery', question: 'When is an order complete?', answer: 'After the seller ships the item, the buyer marks it delivered on receipt. The order can then be reviewed.', keywords: ['delivery','delivered','shipping','shipped','complete order','track order','order status'] },
  { id: 'reviews', question: 'When can I leave a review?', answer: 'A buyer can review a delivered order once. Reviews are intended to help buyers assess seller trust.', keywords: ['review','reviews','rating','ratings','leave feedback'] },
  { id: 'wishlist', question: 'How do I save a listing?', answer: 'Select the heart on a listing to save it to your wishlist. This storefront keeps saved listings on the current device.', keywords: ['wishlist','wish list','save listing','save a listing','favorites','favourites','saved listings'] },
  { id: 'condition', question: 'What do the condition labels mean?', answer: 'Listings can be new, like new, used or refurbished. Read the description and photos for details about the individual item.', keywords: ['condition','like new','refurbished','used mean'] },
  { id: 'moderation', question: 'Why is a listing not visible yet?', answer: 'New seller listings are intended to remain pending until an admin approves them. Only approved or active listings appear in public browsing.', keywords: ['pending listing','listing not visible','listing pending','moderation','moderated'] },
  { id: 'search', question: 'How can I find an item?', answer: 'Open Browse listings to search titles and descriptions. You can filter by category, condition, location and price, and sort by newest, price or views.', keywords: ['how to search','find an item','filter listings','search listings','browse listings'] },
  { id: 'refund', question: 'Can I get a refund?', answer: 'Refunds are part of the planned admin order workflow. This preview cannot process refunds, and no refund timeline has been established.', keywords: ['refund','refunds','money back','cancel order','cancellation'] }
];
function normalize(value: string) {
  return ' ' + value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}
export function findMatchingFaqs(message: string, limit = 2): FaqEntry[] {
  const text = normalize(message);
  return FAQ_ENTRIES.map(entry => ({
    entry,
    score: entry.keywords.reduce((score, keyword) => score + (text.includes(normalize(keyword)) ? keyword.split(' ').length : 0), 0)
  })).filter(x => x.score > 0).sort((a,b) => b.score - a.score).slice(0, limit).map(x => x.entry);
}
