// One Idempotency-Key per checkout attempt (R5).
//
// order-service treats a repeat of POST /api/orders with the same key (same customer, within 24 h) as the
// same order: it answers 201 with the original order_id and moves no stock. So the app keeps one key for as
// long as the customer is trying to place the same basket (a retry after a timeout, the Retry button, a
// second tap on CONFIRM ORDER) and starts a new one once that order is placed or the basket changes.
//
// "Same basket" is what the server fingerprints (Backend apps/order-service/src/utils/idempotency.js
// requestHash): customer, meal time, target date and the (food_item_id, quantity) lines. A key sent with a
// different fingerprint is refused with 422 IDEMPOTENCY_KEY_REUSED, so the two must agree.
//
// Kept in memory only: the cart is not persisted either, so a cold start begins a new checkout anyway.

import type { CreateOrderRequest } from '../types/api.types';

// Backend apps/order-service/src/utils/schemas.js IDEMPOTENCY_KEY. A UUID fits.
export const IDEMPOTENCY_KEY = /^[A-Za-z0-9_\-:.]{8,128}$/;

/** What the server compares a replayed key against, in a stable form. */
export function orderFingerprint(order: Pick<CreateOrderRequest, 'customer_id' | 'meal_time' | 'items'> & { target_date?: string }): string {
  const lines = (order.items || [])
    .map((it) => [Number(it.food_item_id), Number(it.quantity)])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return JSON.stringify({
    customer_id: String(order.customer_id),
    meal_time: order.meal_time,
    target_date: order.target_date || null,
    lines,
  });
}

function randomBytes(n: number): Uint8Array {
  const bytes = new Uint8Array(n);
  const c = (globalThis as any).crypto;
  if (c?.getRandomValues) {
    c.getRandomValues(bytes);
  } else {
    // Hermes has no Web Crypto. The key only has to be unique among one customer's checkouts in 24 h,
    // and nothing is secret about it, so Math.random is enough here.
    for (let i = 0; i < n; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

/** A random UUID v4. */
export function newIdempotencyKey(): string {
  const b = randomBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Holds the key of the checkout in progress. */
export class CheckoutKey {
  private current: { fingerprint: string; key: string } | null = null;

  constructor(private generate: () => string = newIdempotencyKey) {}

  /** The key for this basket: the same one again while the basket is unchanged, a new one when it changed. */
  keyFor(order: Parameters<typeof orderFingerprint>[0]): string {
    const fingerprint = orderFingerprint(order);
    if (this.current?.fingerprint !== fingerprint) this.current = { fingerprint, key: this.generate() };
    return this.current.key;
  }

  /** A fresh key for this basket, replacing the current one. */
  rotate(order: Parameters<typeof orderFingerprint>[0]): string {
    this.current = null;
    return this.keyFor(order);
  }

  /** The order was placed: the next checkout gets a new key. */
  clear(): void {
    this.current = null;
  }
}
