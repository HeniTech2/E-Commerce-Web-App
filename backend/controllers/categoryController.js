import prisma from "../prismaClient.js";

const slugify = (s = "") =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Public: visible categories for the storefront
const listCategories = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isVisible: true },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    });
    res.json({ success: true, categories });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Admin: every category, with how many products use it
const listAllCategories = async (req, res) => {
  try {
    const [categories, products] = await Promise.all([
      prisma.category.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] }),
      prisma.product.groupBy({ by: ["category"], _count: { _all: true } }),
    ]);
    const counts = Object.fromEntries(products.map((p) => [p.category, p._count._all]));
    res.json({
      success: true,
      categories: categories.map((c) => ({ ...c, productCount: counts[c.slug] || 0 })),
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const addCategory = async (req, res) => {
  try {
    const { name, description, order, isVisible } = req.body;
    if (!name?.trim()) return res.json({ success: false, message: "Category name is required" });

    const slug = slugify(req.body.slug || name);
    const exists = await prisma.category.findUnique({ where: { slug } });
    if (exists) return res.json({ success: false, message: "A category with this slug already exists" });

    const category = await prisma.category.create({
      data: {
        name: name.trim(),
        slug,
        description: description || null,
        image: req.file?.path || null,
        order: Number(order) || 0,
        isVisible: isVisible === undefined ? true : isVisible === "true" || isVisible === true,
      },
    });
    res.json({ success: true, category });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const updateCategory = async (req, res) => {
  try {
    const { id, name, description, order, isVisible } = req.body;
    if (!id) return res.json({ success: false, message: "id is required" });

    const data = {};
    if (name !== undefined) data.name = name.trim();
    if (description !== undefined) data.description = description || null;
    if (order !== undefined) data.order = Number(order) || 0;
    if (isVisible !== undefined) data.isVisible = isVisible === "true" || isVisible === true;
    if (req.file?.path) data.image = req.file.path;

    const category = await prisma.category.update({ where: { id }, data });
    res.json({ success: true, category });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const removeCategory = async (req, res) => {
  try {
    const { id } = req.body;
    await prisma.category.delete({ where: { id } });
    res.json({ success: true, message: "Category removed" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export { listCategories, listAllCategories, addCategory, updateCategory, removeCategory };