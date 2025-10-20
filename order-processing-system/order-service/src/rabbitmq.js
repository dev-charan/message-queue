const amqp = require("amqplib");

let connection = null;
let channel = null;

async function connectRabbitMQ() {
  if (!connection) {
    console.log("🔗 Connecting to RabbitMQ...");
    connection = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();

    // Create exchange and queue
    await channel.assertExchange("order_exchange", "direct", { durable: true });
    await channel.assertQueue("order_queue", { durable: true });
    await channel.bindQueue("order_queue", "order_exchange", "order.created");

    console.log("✅ RabbitMQ connected and queues ready");
  }
  return { connection, channel };
}

async function publishOrderCreated(order) {
  const { channel } = await connectRabbitMQ();
  const message = JSON.stringify(order);

  channel.publish("order_exchange", "order.created", Buffer.from(message), {
    persistent: true,
  });

  console.log(`📤 Published order_created: ${order.id}`);
}

module.exports = { publishOrderCreated };
