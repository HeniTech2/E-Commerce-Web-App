import prisma from "../prismaClient.js";

const slugify = (s = "") =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const toBool = (v) => v === "true" || v === true;

// Makes a slug that is not used yet (adds -2, -3 ... when needed).
// `ignoreId` lets a post keep its own slug when it is edited.
const uniqueSlug = async (base, ignoreId) => {
  const root = slugify(base) || `post-${Date.now()}`;
  let slug = root;
  let n = 2;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const found = await prisma.blogPost.findUnique({ where: { slug } });
    if (!found || found.id === ignoreId) return slug;
    slug = `${root}-${n++}`;
  }
};

// Public: published posts, newest first (the body is left out to keep the list small)
const listPosts = async (req, res) => {
  try {
    const posts = await prisma.blogPost.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        image: true,
        category: true,
        author: true,
        createdAt: true,
      },
    });
    res.json({ success: true, posts });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Public: one published post by its slug
const getPost = async (req, res) => {
  try {
    const { slug } = req.params;
    const post = await prisma.blogPost.findUnique({ where: { slug } });
    if (!post || !post.published) {
      return res.json({ success: false, message: "Post not found" });
    }
    res.json({ success: true, post });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Admin: every post, including drafts
const listAllPosts = async (req, res) => {
  try {
    const posts = await prisma.blogPost.findMany({ orderBy: { createdAt: "desc" } });
    res.json({ success: true, posts });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const addPost = async (req, res) => {
  try {
    const { title, excerpt, body, category, author, published } = req.body;
    if (!title?.trim()) return res.json({ success: false, message: "Title is required" });
    if (!body?.trim()) return res.json({ success: false, message: "Post content is required" });

    const slug = await uniqueSlug(req.body.slug || title);

    const post = await prisma.blogPost.create({
      data: {
        title: title.trim(),
        slug,
        excerpt: excerpt?.trim() || null,
        body: body.trim(),
        image: req.file?.path || null,
        category: category?.trim() || "Style",
        author: author?.trim() || "Yuna Team",
        published: published === undefined ? true : toBool(published),
      },
    });
    res.json({ success: true, post });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const updatePost = async (req, res) => {
  try {
    const { id, title, excerpt, body, category, author, published } = req.body;
    if (!id) return res.json({ success: false, message: "id is required" });

    const data = {};
    if (title !== undefined) {
      if (!title.trim()) return res.json({ success: false, message: "Title is required" });
      data.title = title.trim();
    }
    if (req.body.slug !== undefined && req.body.slug.trim()) {
      data.slug = await uniqueSlug(req.body.slug, id);
    }
    if (excerpt !== undefined) data.excerpt = excerpt.trim() || null;
    if (body !== undefined) {
      if (!body.trim()) return res.json({ success: false, message: "Post content is required" });
      data.body = body.trim();
    }
    if (category !== undefined) data.category = category.trim() || "Style";
    if (author !== undefined) data.author = author.trim() || "Yuna Team";
    if (published !== undefined) data.published = toBool(published);
    if (req.file?.path) data.image = req.file.path;

    const post = await prisma.blogPost.update({ where: { id }, data });
    res.json({ success: true, post });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const removePost = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) return res.json({ success: false, message: "id is required" });
    await prisma.blogPost.delete({ where: { id } });
    res.json({ success: true, message: "Post removed" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export { listPosts, getPost, listAllPosts, addPost, updatePost, removePost };