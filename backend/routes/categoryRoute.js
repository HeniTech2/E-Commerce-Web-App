import express from "express";
import { listCategories, listAllCategories, addCategory, updateCategory, removeCategory } from "../controllers/categoryController.js";
import upload from "../middleware/multer.js";
import adminAuth from "../middleware/adminAuth.js";

const categoryRouter = express.Router();

categoryRouter.get("/list", listCategories);
categoryRouter.get("/all", adminAuth, listAllCategories);
categoryRouter.post("/add", adminAuth, upload.single("image"), addCategory);
categoryRouter.post("/update", adminAuth, upload.single("image"), updateCategory);
categoryRouter.post("/remove", adminAuth, removeCategory);

export default categoryRouter;