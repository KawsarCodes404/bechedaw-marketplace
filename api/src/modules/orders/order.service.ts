import type { SessionUserInfo } from '../../middleware/require-role.js';
import catalogRepository from '../catalog/catalog.repository.js';
import type { Order, OrderStatus } from './order.model.js';
import orderRepository from './order.repository.js';

export async function placeOrder(
  user: SessionUserInfo,
  input: Record<string, unknown>
): Promise<
  | { status: 'created'; order: Order }
  | { status: 'invalid'; message: string }
  | { status: 'not_found' }
  | { status: 'own_listing' }
> {
  const listingId = typeof input.listingId === 'string' ? input.listingId.trim() : '';
  const shippingName = typeof input.shippingName === 'string' ? input.shippingName.trim() : '';
  const shippingAddress = typeof input.shippingAddress === 'string' ? input.shippingAddress.trim() : '';
  const shippingPhone = typeof input.shippingPhone === 'string' ? input.shippingPhone.trim() : '';

  if (!listingId) return { status: 'invalid', message: 'Listing id is required.' };
  if (shippingName.length < 2 || shippingName.length > 80) {
    return { status: 'invalid', message: 'Enter the recipient full name.' };
  }
  if (shippingAddress.length < 5 || shippingAddress.length > 300) {
    return { status: 'invalid', message: 'Enter a complete shipping address.' };
  }
  if (shippingPhone.length < 6 || shippingPhone.length > 25) {
    return { status: 'invalid', message: 'Enter a valid phone number.' };
  }

  const listing = await catalogRepository.getListing(listingId);
  if (!listing) return { status: 'not_found' };
  if (listing.sellerId === user.id) return { status: 'own_listing' };

  const order = await orderRepository.createOrder({
    listingId: listing._id,
    listingTitle: listing.title,
    listingImage: listing.images[0] || '/images/chair.jpg',
    buyerId: user.id,
    buyerName: user.name,
    buyerEmail: user.email,
    sellerId: listing.sellerId,
    sellerName: listing.sellerName,
    amount: listing.price,
    currency: 'BDT',
    shippingName,
    shippingAddress,
    shippingPhone,
    status: 'pending',
    paymentStatus: 'unpaid',
  });

  return { status: 'created', order };
}

export async function getOrderForViewer(orderId: string, viewer: SessionUserInfo) {
  const order = await orderRepository.findOrderById(orderId);
  if (!order) return null;
  if (viewer.role !== 'admin' && order.buyerId !== viewer.id && order.sellerId !== viewer.id) {
    return null;
  }
  return order;
}

export async function getBuyerOrders(userId: string) {
  return orderRepository.listOrdersByBuyer(userId);
}

export async function getSellerSales(userId: string) {
  return orderRepository.listOrdersBySeller(userId);
}

export async function getAllOrders() {
  return orderRepository.listAllOrders();
}

export async function transitionOrderStatus(
  orderId: string,
  nextStatus: unknown,
  actor: SessionUserInfo
): Promise<
  | { status: 'updated'; order: Order }
  | { status: 'not_found' }
  | { status: 'forbidden'; message: string }
  | { status: 'invalid'; message: string }
> {
  const order = await orderRepository.findOrderById(orderId);
  if (!order) return { status: 'not_found' };

  const target = nextStatus as OrderStatus;
  const now = new Date().toISOString();

  if (target === 'shipped') {
    if (actor.role !== 'admin' && order.sellerId !== actor.id) {
      return { status: 'forbidden', message: 'Only the seller or an admin can mark this order shipped.' };
    }
    if (order.status !== 'paid') {
      return { status: 'invalid', message: 'Only paid orders can be marked shipped.' };
    }
    const updated = await orderRepository.updateOrderStatus(orderId, { status: 'shipped', shippedAt: now }, 'paid');
    return updated ? { status: 'updated', order: updated } : { status: 'invalid', message: 'Order could not be updated.' };
  }

  if (target === 'delivered') {
    if (actor.role !== 'admin' && order.buyerId !== actor.id && order.sellerId !== actor.id) {
      return { status: 'forbidden', message: 'Only the buyer, seller, or an admin can confirm delivery.' };
    }
    if (order.status !== 'shipped') {
      return { status: 'invalid', message: 'Only shipped orders can be marked delivered.' };
    }
    const updated = await orderRepository.updateOrderStatus(orderId, { status: 'delivered', deliveredAt: now }, 'shipped');
    return updated ? { status: 'updated', order: updated } : { status: 'invalid', message: 'Order could not be updated.' };
  }

  if (target === 'cancelled') {
    if (actor.role !== 'admin' && order.buyerId !== actor.id) {
      return { status: 'forbidden', message: 'Only the buyer or an admin can cancel this order.' };
    }
    if (order.status !== 'pending') {
      return { status: 'invalid', message: 'Only unpaid pending orders can be cancelled.' };
    }
    const updated = await orderRepository.updateOrderStatus(orderId, { status: 'cancelled' }, 'pending');
    return updated ? { status: 'updated', order: updated } : { status: 'invalid', message: 'Order could not be updated.' };
  }

  if (target === 'refunded') {
    if (actor.role !== 'admin') {
      return { status: 'forbidden', message: 'Only an admin can refund orders.' };
    }
    if (!['paid', 'shipped', 'delivered'].includes(order.status)) {
      return { status: 'invalid', message: 'Only paid orders can be refunded.' };
    }
    const updated = await orderRepository.updateOrderStatus(orderId, { status: 'refunded', paymentStatus: 'refunded' });
    return updated ? { status: 'updated', order: updated } : { status: 'invalid', message: 'Order could not be updated.' };
  }

  return { status: 'invalid', message: 'Invalid order status transition.' };
}

export default {
  placeOrder,
  getOrderForViewer,
  getBuyerOrders,
  getSellerSales,
  getAllOrders,
  transitionOrderStatus,
};
