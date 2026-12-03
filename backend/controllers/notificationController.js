import prisma from "../prismaClient.js";

// Helper used by other controllers (e.g. orders) to notify a customer.
// It never throws: a failed notification must not break the order flow.
const createNotification = async ({ userId, title, body = null, link = null }) => {
  try {
    if (!userId || !title) return null;
    return await prisma.notification.create({
      data: { userId, title, body, link },
    });
  } catch (error) {
    console.log("Could not create notification:", error.message);
    return null;
  }
};

// Customer: latest notifications (newest first) plus the unread count
const listNotifications = async (req, res) => {
  try {
    const { userId } = req.body;
    const [notifications, unread] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.notification.count({ where: { userId, read: false } }),
    ]);
    res.json({ success: true, notifications, unread });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Customer: just the unread count (cheap call for the sidebar badge)
const unreadCount = async (req, res) => {
  try {
    const unread = await prisma.notification.count({
      where: { userId: req.body.userId, read: false },
    });
    res.json({ success: true, unread });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Customer: mark one notification as read
const markRead = async (req, res) => {
  try {
    const { userId, id } = req.body;
    if (!id) return res.json({ success: false, message: "id is required" });
    // updateMany with userId makes sure a customer can only change their own
    await prisma.notification.updateMany({ where: { id, userId }, data: { read: true } });
    res.json({ success: true });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Customer: mark all of their notifications as read
const markAllRead = async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.body.userId, read: false },
      data: { read: true },
    });
    res.json({ success: true });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Customer: delete one notification
const removeNotification = async (req, res) => {
  try {
    const { userId, id } = req.body;
    if (!id) return res.json({ success: false, message: "id is required" });
    await prisma.notification.deleteMany({ where: { id, userId } });
    res.json({ success: true });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export {
  createNotification,
  listNotifications,
  unreadCount,
  markRead,
  markAllRead,
  removeNotification,
};