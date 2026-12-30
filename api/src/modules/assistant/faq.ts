export type FaqEntry = { id: string; question: string; answer: string; keywords: string[] };

export const FAQ_ENTRIES: FaqEntry[] = [
  { id: 'sell', question: 'How do I become a seller?', answer: 'Create an account, then submit a seller application from your dashboard under Become a seller. Once an admin approves your application, your role updates to seller and you can publish listings.', keywords: ['how do i sell', 'become a seller', 'seller application', 'apply to sell', 'start selling', 'seller approval'] },
  { id: 'listing', question: 'How do I publish a listing?', answer: 'Approved sellers submit a title, description, image URL, price in BDT, category, condition, and location from Seller Dashboard → My listings. Admin approval makes the listing visible publicly.', keywords: ['publish listing', 'create listing', 'create a listing', 'list an item', 'listing approval', 'post a listing'] },
  { id: 'buy', question: 'How does buying work?', answer: 'Browse listings, open an item, and choose Buy now. Sign in, enter your delivery details at checkout, and pay securely through SSLCommerz in BDT. The order is marked paid only after server-side payment verification.', keywords: ['how do i buy', 'how to buy', 'buying process', 'checkout', 'purchase an item'] },
  { id: 'payments', question: 'How are payments handled?', answer: 'Online payments are processed in BDT via SSLCommerz. After checkout, the server validates the transaction directly with SSLCommerz before marking the order paid and the listing sold.', keywords: ['payment', 'payments', 'pay', 'sslcommerz', 'stripe', 'credit card', 'payment method'] },
  { id: 'delivery', question: 'When is an order complete?', answer: 'After payment verification, the seller marks the order shipped. Once received, the buyer confirms delivery from their dashboard. Delivered orders can then be reviewed.', keywords: ['delivery', 'delivered', 'shipping', 'shipped', 'complete order', 'track order', 'order status'] },
  { id: 'reviews', question: 'When can I leave a review?', answer: 'Buyers can leave one rating and review per delivered order from their dashboard under My orders.', keywords: ['review', 'reviews', 'rating', 'ratings', 'leave feedback'] },
  { id: 'wishlist', question: 'How do I save a listing?', answer: 'Select the heart on a listing to save it to your wishlist. Signed-in accounts persist saved listings to MongoDB; guests keep them on the current device.', keywords: ['wishlist', 'wish list', 'save listing', 'save a listing', 'favorites', 'favourites', 'saved listings'] },
  { id: 'condition', question: 'What do the condition labels mean?', answer: 'Listings can be new, like new, used, or refurbished. Check the item description and photos for details about the individual product.', keywords: ['condition', 'like new', 'refurbished', 'used mean'] },
  { id: 'moderation', question: 'Why is a listing not visible yet?', answer: 'New or edited seller listings remain pending until an admin approves them. Only approved or active listings appear in public browsing.', keywords: ['pending listing', 'listing not visible', 'listing pending', 'moderation', 'moderated'] },
  { id: 'search', question: 'How can I find an item?', answer: 'Open Browse listings to search titles and descriptions. You can filter by category, condition, location, and price, and sort by newest, price, or views.', keywords: ['how to search', 'find an item', 'filter listings', 'search listings', 'browse listings'] },
  { id: 'refund', question: 'Can I get a refund?', answer: 'Unpaid pending orders can be cancelled by the buyer. Admins can mark paid orders refunded from the Admin Dashboard → Orders panel.', keywords: ['refund', 'refunds', 'money back', 'cancel order', 'cancellation'] },
];

function normalize(value: string) {
  return ' ' + value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
}

export function findMatchingFaqs(message: string, limit = 2): FaqEntry[] {
  const text = normalize(message);
  return FAQ_ENTRIES.map((entry) => ({
    entry,
    score: entry.keywords.reduce((score, keyword) => score + (text.includes(normalize(keyword)) ? keyword.split(' ').length : 0), 0),
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.entry);
}
