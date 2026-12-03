import express from "express";
import {
  listPosts,
  getPost,
  listAllPosts,
  addPost,
  updatePost,
  removePost,
} from "../controllers/blogController.js";
import upload from "../middleware/multer.js";
import adminAuth from "../middleware/adminAuth.js";

const blogRouter = express.Router();

// public: the storefront /blog page
blogRouter.get("/list", listPosts);

// admin: every post including drafts (declared before "/:slug" so "all" is not read as a slug)
blogRouter.get("/all", adminAuth, listAllPosts);

// public: one post by slug
blogRouter.get("/:slug", getPost);

// admin: create / edit / delete (cover image is optional)
blogRouter.post("/add", adminAuth, upload.single("image"), addPost);
blogRouter.post("/update", adminAuth, upload.single("image"), updatePost);
blogRouter.post("/remove", adminAuth, removePost);

export default blogRouter;