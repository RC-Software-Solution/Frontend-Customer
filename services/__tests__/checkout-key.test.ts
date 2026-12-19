import { CheckoutKey, IDEMPOTENCY_KEY, newIdempotencyKey, orderFingerprint } from '../order/checkout-key';

const line = (food_item_id: number, quantity: number) =>
  ({ food_item_id, quantity, food_name: `#${food_item_id}`, food_description: 'x', meal_time: 'lunch', meal_type: 'veg', price: 100 }) as const;
const basket = (over: Record<string, any> = {}) => ({
  customer_id: 'u1',
  meal_time: 'lunch' as const,
  target_date: '2026-12-20',
  items: [line(1, 2), line(3, 1)],
  total_price: 300,
  ...over,
});

describe('newIdempotencyKey', () => {
  it('is a UUID v4 the backend accepts', () => {
    for (let i = 0; i < 50; i++) {
      const key = newIdempotencyKey();
      expect(key).toMatch(IDEMPOTENCY_KEY);
      expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
  });

  it('works without Web Crypto (Hermes)', () => {
    const saved = (globalThis as any).crypto;
    Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
    try {
      expect(newIdempotencyKey()).toMatch(IDEMPOTENCY_KEY);
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: saved, configurable: true });
    }
  });

  it('does not repeat', () => {
    const keys = new Set(Array.from({ length: 1000 }, newIdempotencyKey));
    expect(keys.size).toBe(1000);
  });
});

describe('orderFingerprint', () => {
  it('ignores the order of the lines, like the server hash', () => {
    expect(orderFingerprint(basket({ items: [line(3, 1), line(1, 2)] }))).toBe(orderFingerprint(basket()));
  });

  it('ignores price and names, which the server does not hash', () => {
    expect(orderFingerprint(basket({ total_price: 999, items: [{ ...line(1, 2), price: 5 }, line(3, 1)] }))).toBe(
      orderFingerprint(basket()),
    );
  });

  it.each([
    ['quantity', { items: [line(1, 3), line(3, 1)] }],
    ['an extra line', { items: [line(1, 2), line(3, 1), line(4, 1)] }],
    ['meal time', { meal_time: 'dinner' }],
    ['date', { target_date: '2026-12-21' }],
    ['customer', { customer_id: 'u2' }],
  ])('changes with %s', (_name, over) => {
    expect(orderFingerprint(basket(over))).not.toBe(orderFingerprint(basket()));
  });
});

describe('CheckoutKey', () => {
  let n = 0;
  const make = () => new CheckoutKey(() => `key-${++n}-xxxxxxxx`);

  it('keeps the key while the basket is the same', () => {
    const k = make();
    const first = k.keyFor(basket());
    expect(k.keyFor(basket())).toBe(first);
    expect(k.keyFor(basket({ items: [line(3, 1), line(1, 2)] }))).toBe(first);
  });

  it('starts a new key when the basket changes', () => {
    const k = make();
    const first = k.keyFor(basket());
    const second = k.keyFor(basket({ items: [line(1, 3), line(3, 1)] }));
    expect(second).not.toBe(first);
    // Changing it back is a new checkout attempt too
    expect(k.keyFor(basket())).not.toBe(first);
  });

  it('starts a new key after clear (the order was placed)', () => {
    const k = make();
    const first = k.keyFor(basket());
    k.clear();
    expect(k.keyFor(basket())).not.toBe(first);
  });

  it('rotate replaces the key for the same basket', () => {
    const k = make();
    const first = k.keyFor(basket());
    const second = k.rotate(basket());
    expect(second).not.toBe(first);
    expect(k.keyFor(basket())).toBe(second);
  });
});
