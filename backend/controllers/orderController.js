import axios from "axios";
import prisma from "../prismaClient.js";
import { sendOrderConfirmationEmail, sendStatusUpdateEmail } from "../utils/mailer.js";
import { decrementStock } from "./productController.js";
import { createNotification } from "./notificationController.js"; // NEW

const serializeOrder = (order) => ({
  ...order,
  date: Number(order.date),
});

// NEW: short, readable order number used in notification text (same style as the UI)
const orderNo = (id = "") => `#${String(id).slice(0, 8).toUpperCase()}`;

// NEW: what the customer reads when the admin moves an order to a new status
const STATUS_NOTE = {
  "Order Placed": "Your order has been confirmed.",
  Packing: "We are packing your order.",
  Shipped: "Your order is on its way.",
  "Out for delivery": "Your order is out for delivery today.",
  Delivered: "Your order was delivered. Enjoy!",
  "Payment Rejected": "We could not verify your payment. Please contact us.",
};

// COD Order
const placeOrder = async (req, res) => {
  try {
    const { userId, items, amount, address } = req.body;

    if (!userId) {
      return res.json({ success: false, message: "You must be logged in as a customer to place an order." });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.json({ success: false, message: "User account not found. Please log in again." });
    }

    const newOrder = await prisma.order.create({
      data: {
        userId,
        items,
        address,
        amount,
        paymentMethod: "COD",
        payment: false,
        date: BigInt(Date.now()),
      },
    });

    await prisma.user.update({ where: { id: userId }, data: { cartData: {} } });
    await decrementStock(items);

    if (user.email) {
      await sendOrderConfirmationEmail(user.email, user.name, serializeOrder(newOrder));
    }

    // NEW
    await createNotification({
      userId,
      title: "Order placed",
      body: `Thank you! Your order ${orderNo(newOrder.id)} has been placed.`,
      link: `/track?order=${newOrder.id}`,
    });

    res.json({ success: true, message: "Order Placed", order: serializeOrder(newOrder) });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// CBE Bank Transfer — customer submits tx ID + screenshot, held for admin review
const placeOrderCBE = async (req, res) => {
  try {
    const { userId, amount, txId } = req.body;
    let { items, address } = req.body;

    if (!userId) {
      return res.json({ success: false, message: "You must be logged in as a customer to place an order." });
    }

    if (!txId || !txId.trim()) {
      return res.json({ success: false, message: "Please enter the CBE transaction ID from your transfer." });
    }

    if (!req.file) {
      return res.json({ success: false, message: "Please upload a screenshot of your bank transfer." });
    }

    try {
      items = typeof items === "string" ? JSON.parse(items) : items;
      address = typeof address === "string" ? JSON.parse(address) : address;
    } catch {
      return res.json({ success: false, message: "Invalid order data." });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.json({ success: false, message: "User account not found. Please log in again." });
    }

    const newOrder = await prisma.order.create({
      data: {
        userId,
        items,
        address,
        amount: Number(amount),
        paymentMethod: "CBE Transfer",
        payment: false,
        status: "Pending Verification",
        txId: txId.trim(),
        txProof: req.file.path,
        date: BigInt(Date.now()),
      },
    });

    // Stock is NOT decremented yet — only once admin verifies the transfer
    await prisma.user.update({ where: { id: userId }, data: { cartData: {} } });

    if (user.email) {
      await sendOrderConfirmationEmail(user.email, user.name, serializeOrder(newOrder));
    }

    // NEW
    await createNotification({
      userId,
      title: "Payment under review",
      body: `We received your transfer receipt for order ${orderNo(newOrder.id)}. We will confirm it shortly.`,
      link: `/track?order=${newOrder.id}`,
    });

    res.json({ success: true, message: "Order submitted for verification", order: serializeOrder(newOrder) });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Admin: Approve or reject a CBE transfer
const verifyCBEPayment = async (req, res) => {
  try {
    const { orderId, approve } = req.body;

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return res.json({ success: false, message: "Order not found" });

    if (approve) {
      const updated = await prisma.order.update({
        where: { id: orderId },
        data: { payment: true, status: "Order Placed" },
      });

      await decrementStock(order.items);

      const user = await prisma.user.findUnique({ where: { id: order.userId } });
      if (user?.email) {
        await sendStatusUpdateEmail(user.email, user.name, orderId, "Order Placed");
      }

      // NEW
      await createNotification({
        userId: order.userId,
        title: "Payment confirmed",
        body: `Your transfer for order ${orderNo(orderId)} was verified. Your order is confirmed.`,
        link: `/track?order=${orderId}`,
      });

      res.json({ success: true, message: "Payment verified — order confirmed", order: serializeOrder(updated) });
    } else {
      const updated = await prisma.order.update({
        where: { id: orderId },
        data: { status: "Payment Rejected" },
      });

      const user = await prisma.user.findUnique({ where: { id: order.userId } });
      if (user?.email) {
        await sendStatusUpdateEmail(user.email, user.name, orderId, "Payment Rejected");
      }

      // NEW
      await createNotification({
        userId: order.userId,
        title: "Payment rejected",
        body: `We could not verify the transfer for order ${orderNo(orderId)}. Please contact us.`,
        link: `/track?order=${orderId}`,
      });

      res.json({ success: true, message: "Payment rejected", order: serializeOrder(updated) });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Chapa Payment
const placeOrderChapa = async (req, res) => {
  try {
    const { userId, items, amount, address } = req.body;

    if (!userId) {
      return res.json({ success: false, message: "You must be logged in as a customer to place an order." });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.json({ success: false, message: "User not found" });

    // BASE_URL/CLIENT_URL must be set to full, valid URLs (e.g. https://...) —
    // Chapa rejects the request outright if callback_url isn't a real URL.
    if (!process.env.BASE_URL || !/^https?:\/\//.test(process.env.BASE_URL)) {
      return res.json({ success: false, message: "Server misconfiguration: BASE_URL is not set correctly. Please contact support." });
    }
    if (!process.env.CLIENT_URL || !/^https?:\/\//.test(process.env.CLIENT_URL)) {
      return res.json({ success: false, message: "Server misconfiguration: CLIENT_URL is not set correctly. Please contact support." });
    }

    const newOrder = await prisma.order.create({
      data: {
        userId,
        items,
        address,
        amount,
        paymentMethod: "Chapa",
        payment: false,
        date: BigInt(Date.now()),
      },
    });

    // Chapa caps tx_ref at 50 chars — a full UUID-based ref overflows that,
    // so use a short, still-unique ref instead (order is looked up by txRef later).
    const txRef = `mq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

    await prisma.order.update({
      where: { id: newOrder.id },
      data: { txRef },
    });

    const chapaRes = await axios.post(
      "https://api.chapa.co/v1/transaction/initialize",
      {
        amount: amount.toString(),
        currency: "ETB",
        email: user.email,
        first_name: user.name.split(" ")[0],
        last_name: user.name.split(" ").slice(1).join(" ") || user.name,
        tx_ref: txRef,
        callback_url: `${process.env.BASE_URL}/api/order/chapa/verify`,
        return_url: `${process.env.CLIENT_URL}/order-success?orderId=${newOrder.id}`,
        customization: {
          title: "Yuna Payment",
          // Chapa only allows letters, numbers, hyphens, underscores, spaces, dots — no "#"
          description: `Order ${newOrder.id}`,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (chapaRes.data.status === "success") {
      res.json({ success: true, checkout_url: chapaRes.data.data.checkout_url });
    } else {
      await prisma.order.delete({ where: { id: newOrder.id } });
      res.json({ success: false, message: "Failed to initialize Chapa payment" });
    }
  } catch (error) {
    const chapaError = error?.response?.data;
    console.log(chapaError || error.message);

    // Surface Chapa's actual validation reason instead of the generic
    // "Request failed with status code 400" Axios message.
    let message = error.message;
    if (chapaError?.message && typeof chapaError.message === "object") {
      message = Object.values(chapaError.message).flat().join(" ");
    } else if (typeof chapaError?.message === "string") {
      message = chapaError.message;
    }

    res.json({ success: false, message });
  }
};

// Chapa Webhook / Callback
const verifyChapaPayment = async (req, res) => {
  try {
    const { trx_ref } = req.query;
    const txRef = trx_ref || req.body.tx_ref;

    if (!txRef) return res.json({ success: false, message: "No tx_ref provided" });

    const verifyRes = await axios.get(
      `https://api.chapa.co/v1/transaction/verify/${txRef}`,
      { headers: { Authorization: `Bearer ${process.env.CHAPA_SECRET_KEY}` } }
    );

    if (verifyRes.data.status === "success" && verifyRes.data.data.status === "success") {
      const order = await prisma.order.findFirst({ where: { txRef } });
      if (order) {
        // NEW: Chapa can call this endpoint more than once for the same payment.
        // Only the first call should notify the customer.
        const firstTime = !order.payment;

        await prisma.order.update({
          where: { id: order.id },
          data: { payment: true },
        });
        await prisma.user.update({
          where: { id: order.userId },
          data: { cartData: {} },
        });

        await decrementStock(order.items);

        const updatedOrder = await prisma.order.findUnique({ where: { id: order.id } });
        const user = await prisma.user.findUnique({ where: { id: order.userId } });
        if (user?.email) {
          await sendOrderConfirmationEmail(user.email, user.name, serializeOrder(updatedOrder));
        }

        // NEW
        if (firstTime) {
          await createNotification({
            userId: order.userId,
            title: "Payment received",
            body: `Your payment for order ${orderNo(order.id)} was successful.`,
            link: `/track?order=${order.id}`,
          });
        }
      }
      res.json({ success: true });
    } else {
      res.json({ success: false, message: "Payment not verified" });
    }
  } catch (error) {
    console.log(error?.response?.data || error.message);
    res.json({ success: false, message: error.message });
  }
};

// Admin: All Orders
const allOrders = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({ orderBy: { date: "desc" } });
    res.json({ success: true, orders: orders.map(serializeOrder) });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// User Orders
const userOrders = async (req, res) => {
  try {
    const { userId } = req.body;
    const orders = await prisma.order.findMany({
      where: { userId },
      orderBy: { date: "desc" },
    });
    res.json({ success: true, orders: orders.map(serializeOrder) });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// Single Order by ID (used by OrderSuccess on page reload)
const singleOrder = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) return res.json({ success: false, message: "orderId required" });
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return res.json({ success: false, message: "Order not found" });
    res.json({ success: true, order: serializeOrder(order) });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// Update Status
const updateStatus = async (req, res) => {
  try {
    const { orderId, status } = req.body;
    await prisma.order.update({ where: { id: orderId }, data: { status } });

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    const user = await prisma.user.findUnique({ where: { id: order.userId } });
    if (user?.email) {
      await sendStatusUpdateEmail(user.email, user.name, orderId, status);
    }

    // NEW
    await createNotification({
      userId: order.userId,
      title: `Order ${status}`,
      body: `${orderNo(orderId)}: ${STATUS_NOTE[status] || `Your order status is now "${status}".`}`,
      link: `/track?order=${orderId}`,
    });

    res.json({ success: true, message: "Status Updated" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

export {
  placeOrder,
  placeOrderCBE,
  verifyCBEPayment,
  placeOrderChapa,
  verifyChapaPayment,
  allOrders,
  userOrders,
  singleOrder,
  updateStatus,
};