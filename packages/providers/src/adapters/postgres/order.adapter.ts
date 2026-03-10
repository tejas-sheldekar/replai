/**
 * PostgreSQL Order Adapter
 *
 * Default implementation of IOrderProvider using Prisma + PostgreSQL.
 */

import type { PrismaClient } from '@prisma/client';
import type { Order } from '@replai/shared';
import type { IOrderProvider } from '../../interfaces/order.provider';

export class PostgresOrderAdapter implements IOrderProvider {
  constructor(private readonly prisma: PrismaClient) {}

  async getOrderById(tenantId: string, orderId: string): Promise<Order | null> {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, tenantId },
    });
    return order ? this.mapOrder(order) : null;
  }

  async getOrderByNumber(tenantId: string, orderNumber: string): Promise<Order | null> {
    const order = await this.prisma.order.findFirst({
      where: { orderNumber, tenantId },
    });
    return order ? this.mapOrder(order) : null;
  }

  async getCustomerOrders(tenantId: string, customerPhone: string): Promise<Order[]> {
    const orders = await this.prisma.order.findMany({
      where: { tenantId, customerPhone },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(this.mapOrder);
  }

  async getRecentOrders(tenantId: string, customerPhone: string, limit = 5): Promise<Order[]> {
    const orders = await this.prisma.order.findMany({
      where: { tenantId, customerPhone },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return orders.map(this.mapOrder);
  }

  private mapOrder(order: {
    id: string;
    tenantId: string;
    customerPhone: string;
    orderNumber: string;
    status: string;
    items: unknown;
    totalAmount: number;
    trackingUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): Order {
    return {
      id: order.id,
      tenantId: order.tenantId,
      customerPhone: order.customerPhone,
      orderNumber: order.orderNumber,
      status: order.status as Order['status'],
      items: (order.items as Order['items']) ?? [],
      totalAmount: order.totalAmount,
      trackingUrl: order.trackingUrl,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}
