import prisma from "../prismaClient.js";

// Keep Product.rating / Product.reviews in sync with the approved reviews.
const syncProductRating = async (productId) => {
  const agg = await prisma.review.aggregate({
    where: { productId, status: "approved" },
    _avg: { rating: true },
    _count: { _all: true },
  });
  await prisma.product.update({
    where: { id: productId },
    data: {
      rating: Math.round((agg._avg.rating || 0) * 10) / 10,
      reviews: agg._count._all,
    },
  }).catch(() => {});
};

// Customer: submit a review (waits for admin approval)
const addReview = async (req, res) => {
  try {
    const { userId, productId, rating, comment } = req.body;
    const stars = Number(rating);
    if (!productId) return res.json({ success: false, message: "productId is required" });
    if (!(stars >= 1 && stars <= 5)) return res.json({ success: false, message: "Rating must be 1 to 5" });
    if (!comment?.trim()) return res.json({ success: false, message: "Please write a short review" });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.json({ success: false, message: "Please log in again" });

    const already = await prisma.review.findFirst({ where: { productId, userId } });
    if (already) return res.json({ success: false, message: "You already reviewed this product" });

    await prisma.review.create({
      data: { productId, userId, userName: user.name, rating: Math.round(stars), comment: comment.trim().slice(0, 1000) },
    });
    res.json({ success: true, message: "Thanks! Your review will appear once approved." });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Public: approved reviews for one product
const productReviews = async (req, res) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { productId: req.body.productId, status: "approved" },
      orderBy: { createdAt: "desc" },
      select: { id: true, userName: true, rating: true, comment: true, reply: true, createdAt: true },
    });
    res.json({ success: true, reviews });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Customer: my own reviews (any status) with the product name and photo
const myReviews = async (req, res) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { userId: req.body.userId },
      orderBy: { createdAt: "desc" },
    });
    const products = await prisma.product.findMany({
      where: { id: { in: reviews.map((r) => r.productId) } },
      select: { id: true, name: true, image: true },
    });
    const byId = Object.fromEntries(products.map((p) => [p.id, p]));
    res.json({
      success: true,
      reviews: reviews.map((r) => ({
        id: r.id,
        productId: r.productId,
        productName: byId[r.productId]?.name || "Deleted product",
        productImage: byId[r.productId]?.image?.[0] || "",
        rating: r.rating,
        comment: r.comment,
        status: r.status,
        reply: r.reply,
        createdAt: r.createdAt,
      })),
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Admin: every review with the product name
const listReviews = async (req, res) => {
  try {
    const [reviews, products] = await Promise.all([
      prisma.review.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.product.findMany({ select: { id: true, name: true, image: true } }),
    ]);
    const byId = Object.fromEntries(products.map((p) => [p.id, p]));
    res.json({
      success: true,
      reviews: reviews.map((r) => ({
        ...r,
        productName: byId[r.productId]?.name || "Deleted product",
        productImage: byId[r.productId]?.image?.[0] || "",
      })),
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const setReviewStatus = async (req, res) => {
  try {
    const { id, status } = req.body;
    if (!["pending", "approved", "rejected"].includes(status)) return res.json({ success: false, message: "Invalid status" });
    const review = await prisma.review.update({ where: { id }, data: { status } });
    await syncProductRating(review.productId);
    res.json({ success: true, review });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const replyToReview = async (req, res) => {
  try {
    const { id, reply } = req.body;
    const review = await prisma.review.update({ where: { id }, data: { reply: reply?.trim() || null } });
    res.json({ success: true, review });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const removeReview = async (req, res) => {
  try {
    const review = await prisma.review.delete({ where: { id: req.body.id } });
    await syncProductRating(review.productId);
    res.json({ success: true });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export { addReview, myReviews, productReviews, listReviews, setReviewStatus, replyToReview, removeReview };