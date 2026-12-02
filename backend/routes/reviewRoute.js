import express from "express";
import { addReview, productReviews, listReviews, setReviewStatus, replyToReview, removeReview } from "../controllers/reviewController.js";
import adminAuth from "../middleware/adminAuth.js";
import authUser from "../middleware/auth.js";

const reviewRouter = express.Router();

// Storefront
reviewRouter.post("/add", authUser, addReview);
reviewRouter.post("/product", productReviews);

// Admin
reviewRouter.get("/all", adminAuth, listReviews);
reviewRouter.post("/status", adminAuth, setReviewStatus);
reviewRouter.post("/reply", adminAuth, replyToReview);
reviewRouter.post("/remove", adminAuth, removeReview);

export default reviewRouter;