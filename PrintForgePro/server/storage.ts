import {
  users,
  orders,
  orderFiles,
  materials,
  payments,
  orderStatusHistory,
  type User,
  type UpsertUser,
  type InsertOrder,
  type Order,
  type InsertOrderFile,
  type OrderFile,
  type InsertMaterial,
  type Material,
  type InsertPayment,
  type Payment,
  type InsertOrderStatusHistory,
  type OrderWithDetails,
  type UserWithStats,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, count, sum, and, gte, lte } from "drizzle-orm";
import { randomUUID } from "crypto";

// Interface for storage operations
export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  getUserWithStats(id: string): Promise<UserWithStats | undefined>;
  
  // Material operations
  getMaterials(): Promise<Material[]>;
  getMaterialsByTechnology(technology: string): Promise<Material[]>;
  createMaterial(material: InsertMaterial): Promise<Material>;
  
  // Order operations
  createOrder(order: InsertOrder): Promise<Order>;
  getOrder(id: string): Promise<OrderWithDetails | undefined>;
  getOrdersByUser(userId: string): Promise<OrderWithDetails[]>;
  getAllOrders(): Promise<OrderWithDetails[]>;
  updateOrderStatus(orderId: string, status: string, notes?: string, updatedBy?: string): Promise<void>;
  generateOrderNumber(): Promise<string>;
  
  // Order file operations
  addOrderFile(file: InsertOrderFile): Promise<OrderFile>;
  getOrderFiles(orderId: string): Promise<OrderFile[]>;
  
  // Payment operations
  createPayment(payment: InsertPayment): Promise<Payment>;
  updatePaymentStatus(id: string, status: string, transactionId?: string): Promise<void>;
  getPaymentsByOrder(orderId: string): Promise<Payment[]>;
  getAllPayments(): Promise<Payment[]>;
  
  // Analytics operations
  getOrderStats(): Promise<{
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalRevenue: number;
    monthlyRevenue: number;
  }>;
  getTopCustomers(limit?: number): Promise<UserWithStats[]>;
  getMaterialUsageStats(): Promise<{ materialName: string; usage: number; percentage: number }[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations (mandatory for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserWithStats(id: string): Promise<UserWithStats | undefined> {
    const user = await this.getUser(id);
    if (!user) return undefined;

    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, id));

    const totalOrders = userOrders.length;
    const completedOrders = userOrders.filter(o => o.status === 'completed').length;
    const activeOrders = userOrders.filter(o => !['completed', 'cancelled', 'rejected'].includes(o.status!)).length;
    const totalSpent = userOrders
      .filter(o => o.status === 'completed')
      .reduce((sum, order) => sum + parseFloat(order.totalCost?.toString() || '0'), 0);

    return {
      ...user,
      totalOrders,
      completedOrders,
      activeOrders,
      totalSpent,
    };
  }

  // Material operations
  async getMaterials(): Promise<Material[]> {
    return await db.select().from(materials).where(eq(materials.isActive, true));
  }

  async getMaterialsByTechnology(technology: string): Promise<Material[]> {
    return await db
      .select()
      .from(materials)
      .where(and(eq(materials.technology, technology as any), eq(materials.isActive, true)));
  }

  async createMaterial(material: InsertMaterial): Promise<Material> {
    const [newMaterial] = await db.insert(materials).values(material).returning();
    return newMaterial;
  }

  // Order operations
  async generateOrderNumber(): Promise<string> {
    const year = new Date().getFullYear();
    const [result] = await db
      .select({ count: count() })
      .from(orders)
      .where(gte(orders.createdAt, new Date(`${year}-01-01`)));
    
    const orderCount = result.count + 1;
    return `OP-${year}-${orderCount.toString().padStart(3, '0')}`;
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const orderNumber = await this.generateOrderNumber();
    const [newOrder] = await db
      .insert(orders)
      .values({ ...order, orderNumber })
      .returning();
    return newOrder;
  }

  async getOrder(id: string): Promise<OrderWithDetails | undefined> {
    const [order] = await db
      .select()
      .from(orders)
      .leftJoin(users, eq(orders.userId, users.id))
      .leftJoin(materials, eq(orders.materialId, materials.id))
      .where(eq(orders.id, id));

    if (!order) return undefined;

    const files = await this.getOrderFiles(id);
    const payments = await this.getPaymentsByOrder(id);
    const statusHistory = await db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, id))
      .orderBy(desc(orderStatusHistory.createdAt));

    return {
      ...order.orders,
      user: order.users!,
      material: order.materials!,
      files,
      payments,
      statusHistory,
    };
  }

  async getOrdersByUser(userId: string): Promise<OrderWithDetails[]> {
    const userOrders = await db
      .select()
      .from(orders)
      .leftJoin(users, eq(orders.userId, users.id))
      .leftJoin(materials, eq(orders.materialId, materials.id))
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));

    const ordersWithDetails: OrderWithDetails[] = [];
    
    for (const order of userOrders) {
      const files = await this.getOrderFiles(order.orders.id);
      const payments = await this.getPaymentsByOrder(order.orders.id);
      const statusHistory = await db
        .select()
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, order.orders.id))
        .orderBy(desc(orderStatusHistory.createdAt));

      ordersWithDetails.push({
        ...order.orders,
        user: order.users!,
        material: order.materials!,
        files,
        payments,
        statusHistory,
      });
    }

    return ordersWithDetails;
  }

  async getAllOrders(): Promise<OrderWithDetails[]> {
    const allOrders = await db
      .select()
      .from(orders)
      .leftJoin(users, eq(orders.userId, users.id))
      .leftJoin(materials, eq(orders.materialId, materials.id))
      .orderBy(desc(orders.createdAt));

    const ordersWithDetails: OrderWithDetails[] = [];
    
    for (const order of allOrders) {
      const files = await this.getOrderFiles(order.orders.id);
      const payments = await this.getPaymentsByOrder(order.orders.id);
      const statusHistory = await db
        .select()
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, order.orders.id))
        .orderBy(desc(orderStatusHistory.createdAt));

      ordersWithDetails.push({
        ...order.orders,
        user: order.users!,
        material: order.materials!,
        files,
        payments,
        statusHistory,
      });
    }

    return ordersWithDetails;
  }

  async updateOrderStatus(orderId: string, status: string, notes?: string, updatedBy?: string): Promise<void> {
    await db.transaction(async (tx) => {
      // Update order status
      await tx
        .update(orders)
        .set({
          status: status as any,
          updatedAt: new Date(),
          ...(status === 'completed' && { completedAt: new Date() }),
        })
        .where(eq(orders.id, orderId));

      // Add status history entry
      await tx.insert(orderStatusHistory).values({
        orderId,
        status: status as any,
        notes,
        createdBy: updatedBy,
      });
    });
  }

  // Order file operations
  async addOrderFile(file: InsertOrderFile): Promise<OrderFile> {
    const [newFile] = await db.insert(orderFiles).values(file).returning();
    return newFile;
  }

  async getOrderFiles(orderId: string): Promise<OrderFile[]> {
    return await db
      .select()
      .from(orderFiles)
      .where(eq(orderFiles.orderId, orderId));
  }

  // Payment operations
  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [newPayment] = await db.insert(payments).values(payment).returning();
    return newPayment;
  }

  async updatePaymentStatus(id: string, status: string, transactionId?: string): Promise<void> {
    await db
      .update(payments)
      .set({
        status: status as any,
        transactionId,
        ...(status === 'completed' && { paidAt: new Date() }),
      })
      .where(eq(payments.id, id));
  }

  async getPaymentsByOrder(orderId: string): Promise<Payment[]> {
    return await db
      .select()
      .from(payments)
      .where(eq(payments.orderId, orderId))
      .orderBy(desc(payments.createdAt));
  }

  async getAllPayments(): Promise<Payment[]> {
    return await db
      .select()
      .from(payments)
      .orderBy(desc(payments.createdAt));
  }

  // Analytics operations
  async getOrderStats(): Promise<{
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalRevenue: number;
    monthlyRevenue: number;
  }> {
    const [totalOrdersResult] = await db.select({ count: count() }).from(orders);
    const [pendingOrdersResult] = await db
      .select({ count: count() })
      .from(orders)
      .where(eq(orders.status, 'pending_review'));
    const [completedOrdersResult] = await db
      .select({ count: count() })
      .from(orders)
      .where(eq(orders.status, 'completed'));

    const [totalRevenueResult] = await db
      .select({ revenue: sum(orders.totalCost) })
      .from(orders)
      .where(eq(orders.status, 'completed'));

    const currentMonth = new Date();
    currentMonth.setDate(1);
    const [monthlyRevenueResult] = await db
      .select({ revenue: sum(orders.totalCost) })
      .from(orders)
      .where(
        and(
          eq(orders.status, 'completed'),
          gte(orders.completedAt, currentMonth)
        )
      );

    return {
      totalOrders: totalOrdersResult.count,
      pendingOrders: pendingOrdersResult.count,
      completedOrders: completedOrdersResult.count,
      totalRevenue: parseFloat(totalRevenueResult.revenue?.toString() || '0'),
      monthlyRevenue: parseFloat(monthlyRevenueResult.revenue?.toString() || '0'),
    };
  }

  async getTopCustomers(limit = 10): Promise<UserWithStats[]> {
    const topCustomers = await db
      .select({
        user: users,
        totalSpent: sum(orders.totalCost),
        totalOrders: count(orders.id),
      })
      .from(users)
      .leftJoin(orders, eq(users.id, orders.userId))
      .where(eq(orders.status, 'completed'))
      .groupBy(users.id)
      .orderBy(desc(sum(orders.totalCost)))
      .limit(limit);

    return topCustomers.map(customer => ({
      ...customer.user,
      totalSpent: parseFloat(customer.totalSpent?.toString() || '0'),
      totalOrders: customer.totalOrders,
      completedOrders: customer.totalOrders, // All counted orders are completed
      activeOrders: 0, // Would need separate query for active orders
    }));
  }

  async getMaterialUsageStats(): Promise<{ materialName: string; usage: number; percentage: number }[]> {
    const [totalOrdersResult] = await db.select({ count: count() }).from(orders);
    const totalOrders = totalOrdersResult.count;

    const materialStats = await db
      .select({
        materialName: materials.name,
        usage: count(orders.id),
      })
      .from(materials)
      .leftJoin(orders, eq(materials.id, orders.materialId))
      .groupBy(materials.id, materials.name)
      .orderBy(desc(count(orders.id)));

    return materialStats.map(stat => ({
      materialName: stat.materialName,
      usage: stat.usage,
      percentage: totalOrders > 0 ? Math.round((stat.usage / totalOrders) * 100) : 0,
    }));
  }
}

export const storage = new DatabaseStorage();
