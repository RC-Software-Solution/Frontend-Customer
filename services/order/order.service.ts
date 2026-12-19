/**
 * Order Service
 * Handles all order-related business logic and API calls
 */

import { OrderApiClient } from '../clients/order-api.client';
import { CheckoutKey } from './checkout-key';
import { ErrorUtils } from '../utils/error.utils';
import { logApiError } from '../utils/log';
import { 
  Order, 
  CreateOrderRequest, 
  UpdateOrderRequest,
  GetOrdersRequest
} from '../types/api.types';

// How long to wait before asking again when the server says the same order is still being placed (409).
export const IN_PROGRESS_WAIT_MS = 2000;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class OrderService {
  private orderApiClient: OrderApiClient;
  private checkoutKey = new CheckoutKey();

  constructor(private wait: (ms: number) => Promise<void> = sleep) {
    this.orderApiClient = new OrderApiClient();
  }

  /**
   * Create a new order, idempotently: every attempt at the same basket carries the same Idempotency-Key
   * (see checkout-key.ts), so a retry after a lost answer gets the order that was already placed
   * (a replayed 201, which is a success) instead of a second one.
   *
   * 409 IDEMPOTENCY_IN_PROGRESS: an earlier attempt is still being placed. Wait, ask once more with the same
   * key, and if it is still in progress throw that 409 (classifyCheckoutError calls it 'placing').
   * 422 IDEMPOTENCY_KEY_REUSED: the server saw this key with another basket. Try once with a fresh key.
   */
  async createOrder(orderData: CreateOrderRequest): Promise<{ order_id: string; message: string; replayed: boolean }> {
    try {
      // Validate order data
      this.validateOrderData(orderData);

      let key = this.checkoutKey.keyFor(orderData);
      let result;
      try {
        result = await this.orderApiClient.createOrder(orderData, key);
      } catch (error: any) {
        if (error?.status === 409 && error?.code === 'IDEMPOTENCY_IN_PROGRESS') {
          await this.wait(IN_PROGRESS_WAIT_MS);
        } else if (error?.status === 422 && error?.code === 'IDEMPOTENCY_KEY_REUSED') {
          key = this.checkoutKey.rotate(orderData);
        } else {
          throw error;
        }
        result = await this.orderApiClient.createOrder(orderData, key);
      }

      this.checkoutKey.clear();
      console.log(result.replayed ? '✅ Order was already placed:' : '✅ Order created successfully:', result.order_id);
      return result;
    } catch (error) {
      logApiError('❌ Order creation failed:', error);
      throw ErrorUtils.createApiError(error);
    }
  }

  /**
   * Get order by ID
   */
  async getOrder(orderId: string): Promise<Order> {
    try {
      if (!orderId) {
        throw new Error('Order ID is required');
      }

      const order = await this.orderApiClient.getOrder(orderId);
      return order;
    } catch (error) {
      logApiError('❌ Failed to get order:', error);
      throw ErrorUtils.createApiError(error);
    }
  }

  /**
   * Get orders with filters
   */
  async getOrders(params: GetOrdersRequest = {}): Promise<Order[]> {
    try {
      const orders = await this.orderApiClient.getOrders(params);
      return orders;
    } catch (error) {
      logApiError('❌ Failed to get orders:', error);
      throw ErrorUtils.createApiError(error);
    }
  }

  /**
   * Get current orders (active orders)
   */
  async getCurrentOrders(mealTime?: 'breakfast' | 'lunch' | 'dinner'): Promise<Order[]> {
    try {
      const orders = await this.orderApiClient.getCurrentOrders(mealTime);
      return orders;
    } catch (error) {
      logApiError('❌ Failed to get current orders:', error);
      throw ErrorUtils.createApiError(error);
    }
  }

  /**
   * Get undelivered orders for today (pending, preparing, delivering)
   */
  async getUndeliveredOrdersToday(mealTime?: 'breakfast' | 'lunch' | 'dinner'): Promise<Order[]> {
    try {
      const params: GetOrdersRequest = {
        type: 'current',
        status: 'pending,preparing,delivering',
        date_range: 'today',
      };
      if (mealTime) params.meal_time = mealTime;
      const orders = await this.orderApiClient.getOrders(params);
      return orders;
    } catch (error) {
      logApiError('❌ Failed to get undelivered orders:', error);
      throw ErrorUtils.createApiError(error);
    }
  }

  /**
   * Get pending payment orders (unpaid orders) - all time, not just today
   */
  async getPendingPaymentOrders(): Promise<Order[]> {
    try {
      // Checkout blocks on every unpaid order of any status (order.controller.js:31-36), so ask for exactly those; type 'pending' hid delivery_failed ones.
      // ponytail: 50 is far above the 2-order block (the backend's default limit is 10); page it if the rule ever changes
      const params: GetOrdersRequest = { type: 'all', payment_status: 'unpaid', limit: 50 };
      return await this.orderApiClient.getOrders(params);
    } catch (error) {
      logApiError('❌ Failed to get pending payment orders:', error);
      throw ErrorUtils.createApiError(error);
    }
  }

  /**
   * Get order history
   */
  async getOrderHistory(page = 1, limit = 20): Promise<Order[]> {
    try {
      return await this.orderApiClient.getOrders({ type: 'all', page, limit });
    } catch (error) {
      logApiError('❌ Failed to get order history:', error);
      throw ErrorUtils.createApiError(error);
    }
  }

  /**
   * Update order
   */
  async updateOrder(orderId: string, orderData: UpdateOrderRequest): Promise<{ message: string }> {
    try {
      if (!orderId) {
        throw new Error('Order ID is required');
      }

      // Validate update data
      this.validateUpdateOrderData(orderData);

      const result = await this.orderApiClient.updateOrder(orderId, orderData);
      
      console.log('✅ Order updated successfully:', orderId);
      return result;
    } catch (error) {
      logApiError('❌ Order update failed:', error);
      throw ErrorUtils.createApiError(error);
    }
  }

  /**
   * Delete order
   */
  async deleteOrder(orderId: string): Promise<{ message: string }> {
    try {
      if (!orderId) {
        throw new Error('Order ID is required');
      }

      const result = await this.orderApiClient.deleteOrder(orderId);
      console.log('✅ Order deleted successfully:', orderId);
      return result;
    } catch (error) {
      logApiError('❌ Order deletion failed:', error);
      throw ErrorUtils.createApiError(error);
    }
  }

  /**
   * Validate order data before creation
   */
  private validateOrderData(orderData: CreateOrderRequest): void {
    if (!orderData.customer_id) {
      throw new Error('Customer ID is required');
    }
    if (!orderData.items || orderData.items.length === 0) {
      throw new Error('Order must contain at least one item');
    }
    if (orderData.total_price <= 0) {
      throw new Error('Total price must be greater than 0');
    }
    if (!orderData.meal_time) {
      throw new Error('Meal time is required');
    }

    // Validate each item
    orderData.items.forEach((item, index) => {
      if (!item.food_name) {
        throw new Error(`Item ${index + 1}: Food name is required`);
      }
      if (!item.food_description) {
        throw new Error(`Item ${index + 1}: Food description is required`);
      }
      if (!item.meal_time) {
        throw new Error(`Item ${index + 1}: Meal time is required`);
      }
      if (!item.meal_type) {
        throw new Error(`Item ${index + 1}: Meal type is required`);
      }
      if (item.quantity <= 0) {
        throw new Error(`Item ${index + 1}: Quantity must be greater than 0`);
      }
      if (item.price <= 0) {
        throw new Error(`Item ${index + 1}: Price must be greater than 0`);
      }
    });
  }

  /**
   * Validate order update data
   */
  private validateUpdateOrderData(orderData: UpdateOrderRequest): void {
    if (!orderData.items || orderData.items.length === 0) {
      throw new Error('Order must contain at least one item');
    }

    // Validate items
    orderData.items.forEach((item, index) => {
      if (!item.food_item_id || item.food_item_id <= 0) {
        throw new Error(`Item ${index + 1}: Valid food item ID is required`);
      }
      if (item.quantity <= 0) {
        throw new Error(`Item ${index + 1}: Quantity must be greater than 0`);
      }
    });
  }
}
