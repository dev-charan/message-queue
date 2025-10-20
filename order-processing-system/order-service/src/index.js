require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { PrismaClient } = require("@prisma/client");
const { publishOrderCreated } = require("./rabbitmq");

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    service: "order-service",
    timestamp: new Date().toISOString(),
  });
});

app.post("/order", async (req, res) => {
  try {
    const { userId, email, amount } = req.body;
    if (!userId || !email || !amount) {
      return res
        .status(400)
        .json({ error: "Missing required fields: userId, email, amount" });
    }

    // Create order
    const order = await prisma.order.create({
      data: {
        userId,
        email,
        amount: parseFloat(amount),
      },
    });

    console.log(`🆕 New order created: ${order.id}`);

    await publishOrderCreated(order);

    res.status(201).json({
      message: "Order created successfully",
      orderId: order.id,
      order,
    });

  } catch (error) {
    console.error("Error creatng the order",error);
res
  .status(500)
  .json({ error: "Failed to create order", details: error.message });    
  }
});

app.get('/orders', async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(orders);
  } catch (error) {
    console.error('❌ Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Order Service running on port ${PORT}`);
  console.log(`📊 Health: http://localhost:${PORT}/health`);
});