import express from "express";
import {
  listNotifications,
  unreadCount,
  markRead,
  markAllRead,
  removeNotification,
} from "../controllers/notificationController.js";
import authUser from "../middleware/auth.js";

const notificationRouter = express.Router();

// Customer only: authUser puts the logged-in user's id into req.body.userId,
// so a customer can only ever read or change their own notifications.
notificationRouter.post("/list", authUser, listNotifications);
notificationRouter.post("/unread", authUser, unreadCount);
notificationRouter.post("/read", authUser, markRead);
notificationRouter.post("/read-all", authUser, markAllRead);
notificationRouter.post("/remove", authUser, removeNotification);

export default notificationRouter;