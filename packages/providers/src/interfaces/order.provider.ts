/**
 * Order Provider Interface
 *
 * Defines the contract for accessing order data.
 * Default implementation: PostgresOrderAdapter.
 */

import type { Order } from '@replai/shared';

export interface IOrderProvider {
  /** Get order details by order ID */
  getOrderById(tenantId: string, orderId: string): Promise<Order | null>;

  /** Get order by order number (customer-facing reference) */
  getOrderByNumber(tenantId: string, orderNumber: string): Promise<Order | null>;

  /** Get all orders for a customer (by phone number) */
  getCustomerOrders(tenantId: string, customerPhone: string): Promise<Order[]>;

  /** Get recent orders for a customer */
  getRecentOrders(tenantId: string, customerPhone: string, limit?: number): Promise<Order[]>;
}
