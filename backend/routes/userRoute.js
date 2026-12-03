import express from "express";
import {
  loginUser,
  registerUser,
  adminLogin,
  getProfile,
  updateProfile,
  changePassword,
  listUsers,
  contactUs,
  listAddresses,
  saveAddress,
  setDefaultAddress,
  removeAddress,
  forgotPassword,
  resetPassword,
} from "../controllers/userController.js";
import adminAuth from "../middleware/adminAuth.js";
import authUser from "../middleware/auth.js";

const userRouter = express.Router();

userRouter.post("/register", registerUser);
userRouter.post("/login", loginUser);
userRouter.post("/admin", adminLogin);
userRouter.post("/forgot-password", forgotPassword);
userRouter.post("/reset-password", resetPassword);
userRouter.post("/profile/get", authUser, getProfile);
userRouter.post("/profile", authUser, updateProfile);
userRouter.post("/password", authUser, changePassword);
userRouter.post("/address/list", authUser, listAddresses);
userRouter.post("/address/save", authUser, saveAddress);
userRouter.post("/address/default", authUser, setDefaultAddress);
userRouter.post("/address/remove", authUser, removeAddress);
userRouter.get("/list", adminAuth, listUsers);
userRouter.post("/contact", contactUs);

export default userRouter;