import SSLCommerzPayment from 'sslcommerz-lts';
import { client } from '../../config/db.js';
import { env, getSslCommerzConfig } from '../../config/env.js';
import type { SessionUserInfo } from '../../middleware/require-role.js';
import { getListingAnyStatus, markListingSold } from '../catalog/repository.js';
import {
  findOrderById,
  findOrderByTransactionId,
  updateOrderStatus,
  type OrderStatus,
} from '../orders/repository.js';
import {
  findPaymentByTransactionId,
  insertPayment,
  listAllPayments,
} from './repository.js';

function createSslCommerz() {
  const { storeId, storePass, isLive } = getSslCommerzConfig();
  if (!storeId || !storePass) return null;
  return new SSLCommerzPayment(storeId, storePass, isLive);
}

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  );
}

export type InitPaymentResult =
  | { status: 'ready'; gatewayUrl: string }
  | { status: 'not_found' }
  | { status: 'not_payable'; orderStatus: OrderStatus }
  | { status: 'listing_unavailable' }
  | { status: 'misconfigured' }
  | { status: 'provider_error'; message?: string };

/**
 * Starts an SSLCommerz checkout session for a pending order.
 * Amount is always derived server-side from the persisted order.
 */
export async function initPayment(
  orderId: string,
  viewer: SessionUserInfo
): Promise<InitPaymentResult> {
  const order = await findOrderById(orderId);
  if (!order) return { status: 'not_found' };
  if (viewer.role !== 'admin' && order.buyerId !== viewer.id) {
    return { status: 'not_found' };
  }
  if (order.status !== 'pending' || order.paymentStatus === 'paid') {
    return { status: 'not_payable', orderStatus: order.status };
  }

  const listing = await getListingAnyStatus(order.listingId);
  if (!listing || !['approved', 'active'].includes(listing.status)) {
    return { status: 'listing_unavailable' };
  }

  const sslcz = createSslCommerz();
  if (!sslcz || !env.serverHostUrl) {
    return { status: 'misconfigured' };
  }

  const totalAmount = Number(order.amount.toFixed(2));
  if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
    return { status: 'misconfigured' };
  }

  try {
    const response = await sslcz.init({
      total_amount: totalAmount,
      currency: 'BDT',
      tran_id: order.providerTransactionId,
      success_url: `${env.serverHostUrl}/api/payments/success`,
      fail_url: `${env.serverHostUrl}/api/payments/failure?orderId=${encodeURIComponent(order._id)}`,
      cancel_url: `${env.serverHostUrl}/api/payments/cancel?orderId=${encodeURIComponent(order._id)}`,
      ipn_url: `${env.serverHostUrl}/api/payments/ipn`,
      shipping_method: 'Courier',
      product_name: order.listingTitle.slice(0, 100),
      product_category: listing.categoryId || 'Marketplace',
      product_profile: 'physical-goods',
      cus_name: order.shippingName || viewer.name || 'Buyer',
      cus_email: viewer.email || order.buyerEmail || 'buyer@example.com',
      cus_add1: order.shippingAddress || 'Dhaka',
      cus_add2: order.shippingAddress || 'Dhaka',
      cus_city: listing.location || 'Dhaka',
      cus_state: listing.location || 'Dhaka',
      cus_postcode: '1000',
      cus_country: 'Bangladesh',
      cus_phone: order.shippingPhone || '01700000000',
      ship_name: order.shippingName || viewer.name || 'Buyer',
      ship_add1: order.shippingAddress || 'Dhaka',
      ship_add2: order.shippingAddress || 'Dhaka',
      ship_city: listing.location || 'Dhaka',
      ship_state: listing.location || 'Dhaka',
      ship_postcode: 1000,
      ship_country: 'Bangladesh',
    });

    const gatewayUrl = response?.GatewayPageURL;
    if (typeof gatewayUrl !== 'string' || !gatewayUrl) {
      return {
        status: 'provider_error',
        message: typeof response?.failedreason === 'string' ? response.failedreason : undefined,
      };
    }

    return { status: 'ready', gatewayUrl };
  } catch (error) {
    console.error('SSLCommerz init failed:', error instanceof Error ? error.message : error);
    return { status: 'provider_error' };
  }
}

export type CompletePaymentResult =
  | { status: 'confirmed'; orderId: string }
  | { status: 'duplicate'; orderId: string }
  | { status: 'invalid'; orderId?: string };

/**
 * Verifies an SSLCommerz callback or IPN with `sslcz.validate({ val_id })`,
 * confirms exact BDT amount and transaction ID, then atomically records the
 * payment, marks the order paid, and marks the listing sold.
 */
export async function completePayment(
  notification: Record<string, unknown>
): Promise<CompletePaymentResult> {
  const valId = notification.val_id;
  if (typeof valId !== 'string' || !valId.trim()) {
    return { status: 'invalid' };
  }

  const sslcz = createSslCommerz();
  if (!sslcz) {
    return { status: 'invalid' };
  }

  let validation;
  try {
    validation = await sslcz.validate({ val_id: valId });
  } catch (error) {
    console.error('SSLCommerz payment validation failed:', error instanceof Error ? error.message : error);
    return { status: 'invalid' };
  }

  if (validation?.status !== 'VALID' && validation?.status !== 'VALIDATED') {
    return { status: 'invalid' };
  }

  const tranId =
    typeof validation.tran_id === 'string'
      ? validation.tran_id
      : typeof notification.tran_id === 'string'
        ? notification.tran_id
        : null;
  if (!tranId) return { status: 'invalid' };

  const order = await findOrderByTransactionId(tranId);
  if (!order) return { status: 'invalid' };

  if (order.paymentStatus === 'paid' || ['paid', 'shipped', 'delivered'].includes(order.status)) {
    return { status: 'duplicate', orderId: order._id };
  }

  const reportedAmount = Number(validation.amount);
  const reportedCurrency = validation.currency ?? validation.currency_type;
  if (
    !Number.isFinite(reportedAmount) ||
    Math.round(reportedAmount * 100) !== Math.round(order.amount * 100) ||
    reportedCurrency !== 'BDT'
  ) {
    return { status: 'invalid', orderId: order._id };
  }

  if (await findPaymentByTransactionId(tranId)) {
    return { status: 'duplicate', orderId: order._id };
  }

  const session = client.startSession();
  try {
    await session.withTransaction(async () => {
      const now = new Date().toISOString();

      await insertPayment(
        {
          orderId: order._id,
          orderNumber: order.orderNumber,
          listingId: order.listingId,
          listingTitle: order.listingTitle,
          buyerId: order.buyerId,
          buyerName: order.buyerName,
          provider: 'SSLCOMMERZ',
          providerTransactionId: tranId,
          providerValidationId: valId,
          status: 'succeeded',
          amount: order.amount,
          currency: 'BDT',
        },
        session
      );

      const updatedOrder = await updateOrderStatus(
        order._id,
        {
          status: 'paid',
          paymentStatus: 'paid',
          paymentValidationId: valId,
          paidAt: now,
        },
        'pending',
        session
      );

      if (!updatedOrder) {
        throw new Error('ORDER_NOT_PENDING');
      }

      await markListingSold(order.listingId, session);
    });

    return { status: 'confirmed', orderId: order._id };
  } catch (error) {
    if (isDuplicateKey(error)) {
      return { status: 'duplicate', orderId: order._id };
    }
    console.error('Payment transaction failed:', error instanceof Error ? error.message : error);
    return { status: 'invalid', orderId: order._id };
  } finally {
    await session.endSession();
  }
}

export async function markPaymentFailed(orderId?: string) {
  if (!orderId) return;
  const order = await findOrderById(orderId);
  if (!order || order.paymentStatus === 'paid') return;
  await updateOrderStatus(orderId, { paymentStatus: 'failed' }, 'pending');
}

export async function getAllPayments() {
  return listAllPayments();
}
