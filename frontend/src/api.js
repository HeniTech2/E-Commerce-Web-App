import { activeToken } from "./lib/tokens";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const api = async (path, options = {}) => {
  const token = activeToken();
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { token } : {}),
      ...options.headers,
    },
    ...options,
  });
  return res.json();
};

// Auth
export const loginUser = (email, password) =>
  api("/api/user/login", { method: "POST", body: JSON.stringify({ email, password }) });

export const registerUser = (name, email, password) =>
  api("/api/user/register", { method: "POST", body: JSON.stringify({ name, email, password }) });

export const forgotPassword = (email) =>
  api("/api/user/forgot-password", { method: "POST", body: JSON.stringify({ email }) });

export const resetPassword = (token, password) =>
  api("/api/user/reset-password", { method: "POST", body: JSON.stringify({ token, password }) });

export const adminLogin = (email, password) =>
  api("/api/user/admin", { method: "POST", body: JSON.stringify({ email, password }) });

// Products
export const fetchProducts = () => api("/api/product/list");

const parseJson = async (r) => {
  try {
    return await r.json();
  } catch {
    return { success: false, message: `Server error (${r.status})` };
  }
};

export const addProduct = (formData) =>
  fetch(`${BASE_URL}/api/product/add`, {
    method: "POST",
    headers: { token: activeToken() },
    body: formData,
  }).then(parseJson);

export const updateProduct = (formData) =>
  fetch(`${BASE_URL}/api/product/update`, {
    method: "POST",
    headers: { token: activeToken() },
    body: formData,
  }).then(parseJson);

export const removeProduct = (id) =>
  api("/api/product/remove", { method: "POST", body: JSON.stringify({ id }) });

// Cart
export const getCart = (userId) =>
  api("/api/cart/get", { method: "POST", body: JSON.stringify({ userId }) });

export const addToCartAPI = (userId, itemId, size = "default") =>
  api("/api/cart/add", { method: "POST", body: JSON.stringify({ userId, itemId, size }) });

export const updateCartAPI = (userId, itemId, size = "default", quantity) =>
  api("/api/cart/update", { method: "POST", body: JSON.stringify({ userId, itemId, size, quantity }) });

// Orders
export const placeOrderCOD = (userId, items, amount, address, couponCode = "") =>
  api("/api/order/place", { method: "POST", body: JSON.stringify({ userId, items, amount, address, couponCode }) });

export const placeOrderChapa = (userId, items, amount, address, couponCode = "") =>
  api("/api/order/chapa", { method: "POST", body: JSON.stringify({ userId, items, amount, address, couponCode }) });

// CBE Bank Transfer — multipart because it includes a screenshot file
export const placeOrderCBE = (formData) =>
  fetch(`${BASE_URL}/api/order/cbe`, {
    method: "POST",
    headers: { token: activeToken() },
    body: formData,
  }).then((r) => r.json());

export const verifyCBEPayment = (orderId, approve) =>
  api("/api/order/cbe/verify", { method: "POST", body: JSON.stringify({ orderId, approve }) });

// AI shopping assistant
export const sendChatMessage = (message, history) =>
  api("/api/chat/message", { method: "POST", body: JSON.stringify({ message, history }) });

export const getUserOrders = (userId) =>
  api("/api/order/userorders", { method: "POST", body: JSON.stringify({ userId }) });

export const getOrderById = (orderId) =>
  api("/api/order/single", { method: "POST", body: JSON.stringify({ orderId }) });

export const getAllOrders = () =>
  api("/api/order/list", { method: "POST", body: JSON.stringify({}) });

export const updateOrderStatus = (orderId, status) =>
  api("/api/order/status", { method: "POST", body: JSON.stringify({ orderId, status }) });

// NEW: admin — permanently delete old orders
export const deleteOrders = (orderIds) =>
  api("/api/order/delete", { method: "POST", body: JSON.stringify({ orderIds }) });

// Profile
export const updateProfile = (name, email) =>
  api("/api/user/profile", { method: "POST", body: JSON.stringify({ name, email }) });

export const changePassword = (currentPassword, newPassword) =>
  api("/api/user/password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) });

// Wishlist
export const getWishlist = (userId) =>
  api("/api/wishlist/get", { method: "POST", body: JSON.stringify({ userId }) });

export const toggleWishlistAPI = (userId, productId) =>
  api("/api/wishlist/toggle", { method: "POST", body: JSON.stringify({ userId, productId }) });

// ── Image keys — these are saved as item.image in the DB ─────────────────────
const IMAGE_KEYS = new Set([
  "logoUrl",
  "bgImageUrl",
  "storefrontBgUrl",
  "heroBannerUrl",
  "heroSectionBg",
  "categorySectionBg",
  "featuredSectionBg",
  "paymentSectionBg",
  "newsletterSectionBg",
]);

// ── Admin Settings ────────────────────────────────────────────────────────────
export const getAdminSettings = async () => {
  const data = await api("/api/content/list");
  if (!data.success) return { success: false };

  const settings = {};
  (data.content || []).forEach((item) => {
    if (!item.key.startsWith("admin_")) return;
    const k = item.key.replace("admin_", "");
    // Image fields are stored in item.image; text/color fields in item.body
    if (IMAGE_KEYS.has(k)) {
      settings[k] = item.image || "";
    } else {
      settings[k] = item.body ?? item.title ?? "";
    }
  });

  return { success: true, settings };
};

export const saveAdminSetting = async (key, value) => {
  // Reset: delete all admin_* keys
  if (key === "__reset__") {
    return api("/api/content/list").then(async (data) => {
      if (!data.success) return;
      const adminKeys = (data.content || [])
        .filter((c) => c.key.startsWith("admin_"))
        .map((c) => c.key);
      for (const k of adminKeys) {
        await api("/api/content/remove", {
          method: "POST",
          body: JSON.stringify({ key: k }),
        });
      }
    });
  }

  // Image keys are uploaded as multipart from Settings.jsx — skip here
  if (IMAGE_KEYS.has(key)) return;

  // Save text/color settings as body field
  return api("/api/content/save", {
    method: "POST",
    body: JSON.stringify({
      key: `admin_${key}`,
      body: String(value),
    }),
  });
};


// ── Admin: users / customers ─────────────────────────────────────────────────
export const getAllUsers = () => api("/api/user/list");

// ── Categories ───────────────────────────────────────────────────────────────
const authHeader = () => ({ token: activeToken() });

export const fetchCategories = () => api("/api/category/list");
export const fetchAllCategories = () => api("/api/category/all");
export const saveCategory = (formData, isEdit) =>
  fetch(`${BASE_URL}/api/category/${isEdit ? "update" : "add"}`, {
    method: "POST",
    headers: authHeader(),
    body: formData,
  }).then((r) => r.json());
export const removeCategory = (id) =>
  api("/api/category/remove", { method: "POST", body: JSON.stringify({ id }) });

// ── Coupons ──────────────────────────────────────────────────────────────────
export const getCoupons = () => api("/api/coupon/list");
export const addCoupon = (coupon) =>
  api("/api/coupon/add", { method: "POST", body: JSON.stringify(coupon) });
export const updateCoupon = (coupon) =>
  api("/api/coupon/update", { method: "POST", body: JSON.stringify(coupon) });
export const removeCoupon = (id) =>
  api("/api/coupon/remove", { method: "POST", body: JSON.stringify({ id }) });
export const validateCoupon = (code, subtotal) =>
  api("/api/coupon/validate", { method: "POST", body: JSON.stringify({ code, subtotal }) });


// ── Reviews ──────────────────────────────────────────────────────────────────
export const addReview = (productId, rating, comment) =>
  api("/api/review/add", { method: "POST", body: JSON.stringify({ productId, rating, comment }) });
export const getProductReviews = (productId) =>
  api("/api/review/product", { method: "POST", body: JSON.stringify({ productId }) });
export const getAllReviews = () => api("/api/review/all");
export const setReviewStatus = (id, status) =>
  api("/api/review/status", { method: "POST", body: JSON.stringify({ id, status }) });
export const replyToReview = (id, reply) =>
  api("/api/review/reply", { method: "POST", body: JSON.stringify({ id, reply }) });
export const removeReview = (id) =>
  api("/api/review/remove", { method: "POST", body: JSON.stringify({ id }) });

// ── Messages (contact form inbox) ────────────────────────────────────────────
export const getMessages = () => api("/api/message/list");
export const setMessageStatus = (id, status) =>
  api("/api/message/status", { method: "POST", body: JSON.stringify({ id, status }) });
export const removeMessage = (id) =>
  api("/api/message/remove", { method: "POST", body: JSON.stringify({ id }) });

// ── Saved addresses (customer) ───────────────────────────────────────────────
export const getAddresses = () =>
  api("/api/user/address/list", { method: "POST", body: JSON.stringify({}) });
export const saveAddress = (address) =>
  api("/api/user/address/save", { method: "POST", body: JSON.stringify(address) });
export const setDefaultAddress = (id) =>
  api("/api/user/address/default", { method: "POST", body: JSON.stringify({ id }) });
export const removeAddress = (id) =>
  api("/api/user/address/remove", { method: "POST", body: JSON.stringify({ id }) });

// ── My reviews (customer) ────────────────────────────────────────────────────
export const getMyReviews = () =>
  api("/api/review/mine", { method: "POST", body: JSON.stringify({}) });

// ── Notifications (customer) ─────────────────────────────────────────────────
// The token header identifies the user, so no userId is sent from here.
export const getNotifications = () =>
  api("/api/notification/list", { method: "POST", body: JSON.stringify({}) });
export const getUnreadCount = () =>
  api("/api/notification/unread", { method: "POST", body: JSON.stringify({}) });
export const markNotificationRead = (id) =>
  api("/api/notification/read", { method: "POST", body: JSON.stringify({ id }) });
export const markAllNotificationsRead = () =>
  api("/api/notification/read-all", { method: "POST", body: JSON.stringify({}) });
export const removeNotification = (id) =>
  api("/api/notification/remove", { method: "POST", body: JSON.stringify({ id }) });

// ── Blog ─────────────────────────────────────────────────────────────────────
// Public: published posts for /blog and /blog/:slug
export const fetchBlogPosts = () => api("/api/blog/list");
export const fetchBlogPost = (slug) => api(`/api/blog/${encodeURIComponent(slug)}`);

// Admin: every post (drafts too), create / edit (multipart for the cover image), delete
export const fetchAllBlogPosts = () => api("/api/blog/all");
export const saveBlogPost = (formData, isEdit) =>
  fetch(`${BASE_URL}/api/blog/${isEdit ? "update" : "add"}`, {
    method: "POST",
    headers: authHeader(),
    body: formData,
  }).then(parseJson);
export const removeBlogPost = (id) =>
  api("/api/blog/remove", { method: "POST", body: JSON.stringify({ id }) });