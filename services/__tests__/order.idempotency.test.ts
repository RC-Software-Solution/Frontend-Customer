// POST /orders with an Idempotency-Key, end to end through OrderService, OrderApiClient and BaseApiClient.
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { OrderService, IN_PROGRESS_WAIT_MS } from '../order/order.service';
import { IDEMPOTENCY_KEY } from '../order/checkout-key';
import { TokenUtils } from '../utils/token.utils';
import { API_CONFIG } from '../config/api.config';
import { resetStorage } from './testUtils';

const REFRESH_URL = `${API_CONFIG.BASE_URLS.USER_SERVICE}/users/refresh-token`;

const item = (food_item_id: number, quantity = 1) => ({
  food_item_id,
  quantity,
  food_name: 'Rice',
  food_description: 'Rice and curry',
  meal_time: 'lunch' as const,
  meal_type: 'veg' as const,
  price: 250,
});
const order = (items = [item(1)]) => ({
  customer_id: 'u1',
  items,
  total_price: items.reduce((a, it) => a + it.price * it.quantity, 0),
  meal_time: 'lunch' as const,
  target_date: '2026-12-20',
});

const PLACED = { message: 'Order placed successfully', order_id: 'ORD-1' };
const IN_PROGRESS = { message: 'This order is already being placed. Please wait a moment.', code: 'IDEMPOTENCY_IN_PROGRESS' };
const REUSED = { message: 'This idempotency key was already used for a different order', code: 'IDEMPOTENCY_KEY_REUSED' };

let service: OrderService;
let api: MockAdapter;
let refreshHttp: MockAdapter;
const wait = jest.fn(async (_ms: number) => {});
const keys = () => api.history.post.map((r) => r.headers?.['Idempotency-Key']);

beforeEach(async () => {
  await resetStorage();
  wait.mockClear();
  service = new OrderService(wait);
  api = new MockAdapter((service as any).orderApiClient.getAxiosInstance());
  refreshHttp = new MockAdapter(axios);
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => {
  refreshHttp.restore();
  jest.restoreAllMocks();
});

it('sends an Idempotency-Key the backend accepts', async () => {
  api.onPost('/orders').reply(201, PLACED);
  const res = await service.createOrder(order());
  expect(res).toEqual({ ...PLACED, replayed: false });
  expect(keys()[0]).toMatch(IDEMPOTENCY_KEY);
});

it('reuses the key when the same basket is retried after a failure', async () => {
  api.onPost('/orders').replyOnce(500, { message: 'Server error' }).onPost('/orders').networkErrorOnce();
  api.onPost('/orders').reply(201, PLACED, { 'idempotent-replayed': 'true' });

  await expect(service.createOrder(order())).rejects.toMatchObject({ status: 500 });
  await expect(service.createOrder(order())).rejects.toMatchObject({ status: 0 }); // no answer (offline or timed out)
  const res = await service.createOrder(order());

  expect(res).toEqual({ ...PLACED, replayed: true }); // a replay is the order that was already placed
  const [a, b, c] = keys();
  expect(a).toBe(b);
  expect(b).toBe(c);
});

it('starts a new key once the order is placed', async () => {
  api.onPost('/orders').reply(201, PLACED);
  await service.createOrder(order());
  await service.createOrder(order());
  const [a, b] = keys();
  expect(a).not.toBe(b);
});

it('starts a new key when the basket changes after a failure', async () => {
  api.onPost('/orders').replyOnce(400, { message: 'Insufficient quantity for one or more items' });
  api.onPost('/orders').reply(201, PLACED);
  await expect(service.createOrder(order([item(1, 3)]))).rejects.toMatchObject({ status: 400 });
  await service.createOrder(order([item(1, 2)]));
  const [a, b] = keys();
  expect(a).not.toBe(b);
});

it('keeps the key when the 401 renew-and-replay sends the order again', async () => {
  await TokenUtils.saveTokens('expired', 'ref');
  refreshHttp.onPost(REFRESH_URL).reply(200, { access_token: 'fresh' });
  api.onPost('/orders').replyOnce(401).onPost('/orders').reply(201, PLACED);

  await service.createOrder(order());

  expect(api.history.post).toHaveLength(2);
  expect(api.history.post[1].headers?.Authorization).toBe('Bearer fresh');
  const [a, b] = keys();
  expect(a).toMatch(IDEMPOTENCY_KEY);
  expect(b).toBe(a);
});

describe('409 IDEMPOTENCY_IN_PROGRESS', () => {
  it('waits, asks once more with the same key, and takes the replayed order', async () => {
    api.onPost('/orders').replyOnce(409, IN_PROGRESS);
    api.onPost('/orders').reply(201, PLACED, { 'idempotent-replayed': 'true' });

    const res = await service.createOrder(order());

    expect(wait).toHaveBeenCalledWith(IN_PROGRESS_WAIT_MS);
    expect(res).toEqual({ ...PLACED, replayed: true });
    const [a, b] = keys();
    expect(b).toBe(a);
  });

  it('gives up after one more try with the 409, and keeps the key for the next tap', async () => {
    api.onPost('/orders').replyOnce(409, IN_PROGRESS).onPost('/orders').replyOnce(409, IN_PROGRESS);
    api.onPost('/orders').reply(201, PLACED, { 'idempotent-replayed': 'true' });

    await expect(service.createOrder(order())).rejects.toMatchObject({ status: 409, code: 'IDEMPOTENCY_IN_PROGRESS' });
    expect(api.history.post).toHaveLength(2);
    expect(wait).toHaveBeenCalledTimes(1);

    await service.createOrder(order());
    expect(new Set(keys()).size).toBe(1);
  });
});

describe('422 IDEMPOTENCY_KEY_REUSED', () => {
  it('tries once more with a fresh key', async () => {
    api.onPost('/orders').replyOnce(422, REUSED).onPost('/orders').reply(201, PLACED);
    const res = await service.createOrder(order());
    expect(res.order_id).toBe('ORD-1');
    const [a, b] = keys();
    expect(b).toMatch(IDEMPOTENCY_KEY);
    expect(b).not.toBe(a);
    expect(wait).not.toHaveBeenCalled();
  });

  it('does not loop when the fresh key is refused too', async () => {
    api.onPost('/orders').reply(422, REUSED);
    await expect(service.createOrder(order())).rejects.toMatchObject({ status: 422 });
    expect(api.history.post).toHaveLength(2);
  });
});

it('a refusal that is not about the key is not retried', async () => {
  api.onPost('/orders').reply(400, { message: 'Meal session not found' });
  await expect(service.createOrder(order())).rejects.toMatchObject({ status: 400, message: 'Meal session not found' });
  expect(api.history.post).toHaveLength(1);
  expect(wait).not.toHaveBeenCalled();
});
