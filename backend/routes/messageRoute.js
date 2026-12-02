import express from "express";
import { listMessages, setMessageStatus, removeMessage } from "../controllers/messageController.js";
import adminAuth from "../middleware/adminAuth.js";

const messageRouter = express.Router();

messageRouter.get("/list", adminAuth, listMessages);
messageRouter.post("/status", adminAuth, setMessageStatus);
messageRouter.post("/remove", adminAuth, removeMessage);

export default messageRouter;