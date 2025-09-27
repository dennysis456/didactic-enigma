import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertOrderSchema, insertMaterialSchema, insertPaymentSchema } from "@shared/schema";
import Stripe from "stripe";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";
import fs from "fs";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-08-27.basil",
});

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.stl', '.obj', '.3mf', '.ply'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only STL, OBJ, 3MF, and PLY files are allowed.'));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUserWithStats(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Materials routes
  app.get('/api/materials', async (req, res) => {
    try {
      const { technology } = req.query;
      let materials;
      
      if (technology) {
        materials = await storage.getMaterialsByTechnology(technology as string);
      } else {
        materials = await storage.getMaterials();
      }
      
      res.json(materials);
    } catch (error) {
      console.error("Error fetching materials:", error);
      res.status(500).json({ message: "Failed to fetch materials" });
    }
  });

  app.post('/api/materials', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const materialData = insertMaterialSchema.parse(req.body);
      const material = await storage.createMaterial(materialData);
      res.json(material);
    } catch (error) {
      console.error("Error creating material:", error);
      res.status(500).json({ message: "Failed to create material" });
    }
  });

  // Orders routes
  app.get('/api/orders', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      let orders;
      if (user?.isAdmin) {
        orders = await storage.getAllOrders();
      } else {
        orders = await storage.getOrdersByUser(userId);
      }
      
      res.json(orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.get('/api/orders/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      const order = await storage.getOrder(req.params.id);
      
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      // Check if user owns the order or is admin
      if (order.userId !== userId && !user?.isAdmin) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      res.json(order);
    } catch (error) {
      console.error("Error fetching order:", error);
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  app.post('/api/orders', isAuthenticated, upload.array('files'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const orderData = insertOrderSchema.parse({
        ...req.body,
        userId,
        quantity: parseInt(req.body.quantity) || 1,
        infillDensity: parseInt(req.body.infillDensity) || 20,
        layerHeight: parseFloat(req.body.layerHeight) || 0.2,
      });

      // Create the order
      const order = await storage.createOrder(orderData);

      // Handle file uploads
      if (req.files && req.files.length > 0) {
        for (const file of req.files) {
          const fileName = `${randomUUID()}-${file.originalname}`;
          const filePath = path.join(uploadDir, fileName);
          
          // Move file to permanent location
          fs.renameSync(file.path, filePath);
          
          await storage.addOrderFile({
            orderId: order.id,
            fileName,
            originalName: file.originalname,
            fileSize: file.size,
            fileType: file.mimetype,
            filePath: filePath,
          });
        }
      }

      const fullOrder = await storage.getOrder(order.id);
      res.json(fullOrder);
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  app.patch('/api/orders/:id/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { status, notes } = req.body;
      await storage.updateOrderStatus(req.params.id, status, notes, userId);
      
      const updatedOrder = await storage.getOrder(req.params.id);
      res.json(updatedOrder);
    } catch (error) {
      console.error("Error updating order status:", error);
      res.status(500).json({ message: "Failed to update order status" });
    }
  });

  // Payment routes
  app.post("/api/create-payment-intent", isAuthenticated, async (req: any, res) => {
    try {
      const { orderId } = req.body;
      const userId = req.user.claims.sub;
      
      const order = await storage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      if (order.userId !== userId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const amount = Math.round(parseFloat(order.totalCost?.toString() || '0') * 100); // Convert to cents
      
      const paymentIntent = await stripe.paymentIntents.create({
        amount,
        currency: "usd",
        metadata: {
          orderId: order.id,
          userId,
        },
      });

      // Create payment record
      await storage.createPayment({
        orderId: order.id,
        stripePaymentIntentId: paymentIntent.id,
        amount: order.totalCost!,
        status: 'pending',
        paymentMethod: 'stripe',
      });

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error) {
      console.error("Error creating payment intent:", error);
      res.status(500).json({ message: "Error creating payment intent" });
    }
  });

  app.get('/api/payments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const payments = await storage.getAllPayments();
      res.json(payments);
    } catch (error) {
      console.error("Error fetching payments:", error);
      res.status(500).json({ message: "Failed to fetch payments" });
    }
  });

  // Analytics routes (admin only)
  app.get('/api/analytics/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const stats = await storage.getOrderStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching analytics stats:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  app.get('/api/analytics/top-customers', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const topCustomers = await storage.getTopCustomers();
      res.json(topCustomers);
    } catch (error) {
      console.error("Error fetching top customers:", error);
      res.status(500).json({ message: "Failed to fetch top customers" });
    }
  });

  app.get('/api/analytics/material-usage', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const materialUsage = await storage.getMaterialUsageStats();
      res.json(materialUsage);
    } catch (error) {
      console.error("Error fetching material usage stats:", error);
      res.status(500).json({ message: "Failed to fetch material usage" });
    }
  });

  // Cost estimation endpoint
  app.post('/api/estimate-cost', async (req, res) => {
    try {
      const { materialId, quantity, layerHeight, infillDensity } = req.body;
      
      // This is a simplified cost calculation
      // In a real application, you might analyze the 3D file to get exact dimensions and weight
      const baseCost = 10.00; // Base printing fee
      const materialCostPerGram = 0.10; // This would come from the material data
      const estimatedWeight = 50; // This would be calculated from the file
      
      const materialCost = materialCostPerGram * estimatedWeight * (quantity || 1);
      const printingFee = baseCost * (quantity || 1);
      const processingFee = 8.00;
      
      const total = materialCost + printingFee + processingFee;
      
      res.json({
        materialCost: materialCost.toFixed(2),
        printingFee: printingFee.toFixed(2),
        processingFee: processingFee.toFixed(2),
        total: total.toFixed(2),
      });
    } catch (error) {
      console.error("Error estimating cost:", error);
      res.status(500).json({ message: "Failed to estimate cost" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
