export type Listing = {
  _id: string; title: string; description: string; images: string[]; price: number;
  categoryId: string; condition: 'new' | 'like-new' | 'used' | 'refurbished';
  location: string; sellerId: string; sellerName: string;
  status: 'approved' | 'pending' | 'rejected' | 'sold' | 'active';
  isFeatured: boolean; views: number; createdAt: string; updatedAt: string;
};
export const categories = [
  { _id: 'electronics', name: 'Electronics', description: 'Devices and accessories', image: '/images/headphones.jpg', isActive: true },
  { _id: 'furniture', name: 'Furniture', description: 'Pieces for your space', image: '/images/chair.jpg', isActive: true },
  { _id: 'fashion', name: 'Fashion', description: 'Clothes and accessories', image: '/images/shoes.jpg', isActive: true },
  { _id: 'books', name: 'Books', description: 'Stories and study material', image: '/images/books.jpg', isActive: true },
  { _id: 'home', name: 'Home Appliances', description: 'Useful things for home', image: '/images/lamp.jpg', isActive: true },
  { _id: 'vehicles', name: 'Vehicles', description: 'Ways to get around', image: '/images/bike.jpg', isActive: true }
];
const rows: [string, string, number, string, Listing['condition'], string, string][] = [
  ['Apple MacBook Air M1', 'guide-laptop', 56500, 'electronics', 'like-new', 'Dhaka', 'A well-loved MacBook Air M1 in great condition. A lightweight laptop for work and study.'],
  ['Mid-century Accent Chair', 'guide-chair', 12500, 'furniture', 'like-new', 'Chattogram', 'A carefully kept accent chair with a light wood finish.'],
  ['City Commuter Bicycle', 'guide-bike', 18500, 'vehicles', 'like-new', 'Sylhet', 'A city commuter bicycle ready for everyday rides.'],
  ['A Collection of Classic Novels', 'guide-books', 4200, 'books', 'like-new', 'Rajshahi', 'A collection of classic novels in great condition.'],
  ['Wireless Studio Headphones', 'headphones', 4500, 'electronics', 'like-new', 'Dhaka', 'A lightly used pair of over-ear headphones with a clear, balanced sound. Includes the original cable.'],
  ['Mid-century Lounge Chair', 'chair', 8500, 'furniture', 'used', 'Chattogram', 'A comfortable lounge chair with a warm wood finish. Well cared for and ready for a new home.'],
  ['Everyday Running Sneakers', 'shoes', 3200, 'fashion', 'like-new', 'Dhaka', 'Lightweight running sneakers, worn a handful of times.'],
  ['Slim 14-inch Laptop', 'laptop', 38500, 'electronics', 'refurbished', 'Sylhet', 'A reliable 14-inch laptop for everyday work and study.'],
  ['Classic Wrist Watch', 'watch', 2800, 'fashion', 'used', 'Rajshahi', 'A minimal analog watch with a clean dial and comfortable strap.'],
  ['Paperback Book Collection', 'books', 1200, 'books', 'used', 'Dhaka', 'A collection of gently read books, sold as a set.'],
  ['Mirrorless Camera', 'camera', 26500, 'electronics', 'used', 'Khulna', 'A compact camera for travel and everyday photography.'],
  ['Adjustable Desk Lamp', 'lamp', 1900, 'home', 'like-new', 'Dhaka', 'An adjustable reading lamp for a desk or bedside table.'],
  ['City Bicycle', 'bike', 12500, 'vehicles', 'used', 'Chattogram', 'A practical city bicycle for short commutes.'],
  ['Over-ear Travel Headset', 'headphones', 3900, 'electronics', 'used', 'Sylhet', 'Comfortable wireless headphones for travel and home.'],
  ['Reading Chair', 'chair', 6200, 'furniture', 'like-new', 'Dhaka', 'A well-kept accent chair for a reading corner.'],
  ['Study Book Bundle', 'books', 950, 'books', 'used', 'Rajshahi', 'A useful bundle of pre-owned study books.']
];
export const seedListings: Listing[] = rows.map(([title, image, price, categoryId, condition, location, description], i) => {
  const date = new Date(Date.UTC(2026, 5, 20 - i)).toISOString();
  return { _id: 'listing-' + (i + 1), title, description, images: ['/images/' + image + '.jpg'], price, categoryId, condition, location, sellerId: 'seller-' + (i % 5 + 1), sellerName: ['Nadia Rahman', 'Arif Hossain', 'Maya Islam', 'Tanvir Ahmed', 'Riya Sultana'][i % 5], status: 'approved', isFeatured: i < 4, views: 180 - i * 9, createdAt: date, updatedAt: date };
});
