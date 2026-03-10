/**
 * @replai/shared — Inventory & Product Types
 *
 * Types for the inventory system. Accessed through the InventoryProvider
 * interface (packages/providers) — never imported directly in core logic.
 */

// ---------------------------------------------------------------------------
// Product
// ---------------------------------------------------------------------------

export interface Product {
  id: string;
  tenantId: string;
  name: string;
  sku: string;
  description: string | null;
  category: string | null;
  price: number;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ---------------------------------------------------------------------------
// Stock Info
// ---------------------------------------------------------------------------

export interface StockInfo {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  updatedAt: Date;
}

// ---------------------------------------------------------------------------
// Inventory Update
// ---------------------------------------------------------------------------

export interface InventoryUpdate {
  productId: string;
  quantity: number;
  /** 'set' replaces the quantity, 'adjust' adds/subtracts */
  operation: 'set' | 'adjust';
  updatedBy: string;
}

// ---------------------------------------------------------------------------
// Order
// ---------------------------------------------------------------------------

export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'returned';

export interface Order {
  id: string;
  tenantId: string;
  customerPhone: string;
  orderNumber: string;
  status: OrderStatus;
  items: OrderItem[];
  totalAmount: number;
  trackingUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}
