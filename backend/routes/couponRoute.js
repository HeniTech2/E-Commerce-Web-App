import express from "express";
import { listCoupons, addCoupon, updateCoupon, removeCoupon, validateCoupon, redeemCoupon } from "../controllers/couponController.js";
import adminAuth from "../middleware/adminAuth.js";
import authUser from "../middleware/auth.js";

const couponRouter = express.Router();

// Admin
couponRouter.get("/list", adminAuth, listCoupons);
couponRouter.post("/add", adminAuth, addCoupon);
couponRouter.post("/update", adminAuth, updateCoupon);
couponRouter.post("/remove", adminAuth, removeCoupon);

// Storefront
couponRouter.post("/validate", validateCoupon);
couponRouter.post("/redeem", authUser, redeemCoupon);

export default couponRouter;