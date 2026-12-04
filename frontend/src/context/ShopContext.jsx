import { createContext, useState, useEffect, useCallback } from "react";
import {
  fetchProducts,
  getCart,
  addToCartAPI,
  updateCartAPI,
  getUserOrders,
  placeOrderCOD,
  getWishlist,
  toggleWishlistAPI,
  validateCoupon,
} from "../api";
import { USER_TOKEN_KEY } from "../lib/tokens";

export const ShopContext = createContext(null);

export const currency = "ETB";

export const categories = [
  { id: "habesha", label: "Habesha Wear", seal: "Heritage" },
  { id: "women", label: "Women's Fashion", seal: "New" },
  { id: "men", label: "Men's Fashion", seal: "New" },
  { id: "kids", label: "Kids' Wear", seal: "Cute" },
  { id: "shoes", label: "Shoes", seal: "Comfort" },
  { id: "leather", label: "Bags & Leather", seal: "Crafted" },
  { id: "jewelry", label: "Jewelry & Accessories", seal: "Handmade" },
  { id: "coffee", label: "Coffee & Ceremony", seal: "Original" },
  { id: "home", label: "Home & Decor", seal: "Curated" },
];

export const stockStatus = (stock) => {
  if (stock <= 0) return { label: "Out of stock", dot: "stock-out", text: "text-danger" };
  if (stock <= 5) return { label: `Only ${stock} left`, dot: "stock-low", text: "text-warning" };
  return { label: "In stock", dot: "stock-in", text: "text-success" };
};

export const paymentProviders = [
  { id: "chapa", name: "Chapa (Card/Bank)", color: "#1DBF73", note: "Pay securely online — cards, telebirr, CBE & more." },
  { id: "cbe", name: "CBE Bank Transfer", color: "#D6618A", note: "Transfer manually and upload your receipt — we confirm within a few hours." },
  { id: "cod", name: "Cash on Delivery", color: "#1a1a1a", note: "Pay when your order arrives." },
];

// Shown to customers at checkout when they choose CBE Bank Transfer.
// NOTE: confirm accountName exactly matches the name on the CBE account.
export const cbeBankDetails = {
  bankName: "Commercial Bank of Ethiopia (CBE)",
  accountNumber: "1000132533516",
  accountName: "Henok Amare Abebe",
};

// Decode JWT to get user id
const parseToken = (token) => {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.id;
  } catch {
    return null;
  }
};

// The last product list is remembered in the browser, so a returning visitor
// sees names and photos instantly while the fresh list loads in the background.
const PRODUCTS_CACHE_KEY = "marqato_products_cache_v1";

const readProductsCache = () => {
  try {
    const raw = localStorage.getItem(PRODUCTS_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
};

// Drops lines with a quantity of 0 (older saved carts can contain them)
const cleanCart = (raw) => {
  const out = {};
  for (const [id, sizes] of Object.entries(raw || {})) {
    for (const [size, qty] of Object.entries(sizes || {})) {
      if (Number(qty) > 0) {
        if (!out[id]) out[id] = {};
        out[id][size] = Number(qty);
      }
    }
  }
  return out;
};

const COUPON_KEY = "yuna_coupon";

const readCoupon = () => {
  try {
    const raw = sessionStorage.getItem(COUPON_KEY);
    const c = raw ? JSON.parse(raw) : null;
    return c && typeof c.code === "string" ? c : null;
  } catch {
    return null;
  }
};

// NEW: key for one cart line, and a helper that returns a new Set with that line
// un-ticked (off = true) or ticked again (off = false).
const lineKey = (id, size) => `${id}|${size}`;
const unselect = (set, id, size, off) => {
  const key = lineKey(id, size);
  if (set.has(key) === off) return set;
  const next = new Set(set);
  if (off) next.add(key);
  else next.delete(key);
  return next;
};

export const ShopProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem(USER_TOKEN_KEY) || "");
  const [cachedProducts] = useState(readProductsCache);
  const [products, setProducts] = useState(cachedProducts || []);
  // Only show "loading" when there is nothing to show yet
  const [productsLoading, setProductsLoading] = useState(!cachedProducts);
  const [cart, setCart] = useState({});
  const [orders, setOrders] = useState([]);
  const [wishlist, setWishlist] = useState([]); // array of product ids
  const [coupon, setCoupon] = useState(readCoupon); // { code, type, value, minOrder } or null
  // NEW: cart lines the customer has un-ticked. Everything is ticked by default,
  // so a line is selected unless its key is in this set.
  const [unselected, setUnselected] = useState(() => new Set());

  const userId = token ? parseToken(token) : null;

  // ── Products ──────────────────────────────────────────────────
  const loadProducts = useCallback(async () => {
    try {
      const data = await fetchProducts();
      if (data.success) {
        setProducts(data.products);
        try {
          localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(data.products));
        } catch {
          // Storage full or blocked — the site still works, just without the instant start
        }
      }
    } catch (e) {
      console.error("Failed to load products", e);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  // ── Cart ──────────────────────────────────────────────────────
  const loadCart = useCallback(async () => {
    if (!userId) { setCart({}); return; }
    try {
      const data = await getCart(userId);
      if (data.success) setCart(cleanCart(data.cartData));
    } catch (e) {
      console.error("Failed to load cart", e);
    }
  }, [userId]);

  useEffect(() => { loadCart(); }, [loadCart]);

  const addToCart = async (itemId, size = "default") => {
    setUnselected((prev) => unselect(prev, itemId, size, false)); // NEW
    setCart((prev) => {
      const next = { ...prev };
      if (!next[itemId]) next[itemId] = {};
      next[itemId][size] = (next[itemId][size] || 0) + 1;
      return next;
    });
    if (userId) {
      await addToCartAPI(userId, itemId, size);
    }
  };

  const updateQty = async (itemId, size = "default", qty) => {
    if (qty <= 0) setUnselected((prev) => unselect(prev, itemId, size, false)); // NEW
    setCart((prev) => {
      const next = { ...prev };
      if (!next[itemId]) next[itemId] = {};
      if (qty <= 0) {
        delete next[itemId][size];
        if (Object.keys(next[itemId]).length === 0) delete next[itemId];
      } else {
        next[itemId][size] = qty;
      }
      return next;
    });
    if (userId) {
      await updateCartAPI(userId, itemId, size, qty);
    }
  };

  const removeFromCart = (itemId, size = "default") => updateQty(itemId, size, 0);
  const clearCart = () => {
    setCart({});
    setCoupon(null);
    setUnselected(new Set()); // NEW
  };

  const cartCount = Object.values(cart).reduce(
    (sum, sizes) => sum + Object.values(sizes).reduce((a, b) => a + b, 0),
    0
  );

  const cartTotal = Object.entries(cart).reduce((sum, [id, sizes]) => {
    const p = products.find((p) => p.id === id);
    const qty = Object.values(sizes).reduce((a, b) => a + b, 0);
    return sum + (p ? p.price * qty : 0);
  }, 0);

  const cartItems = Object.entries(cart).flatMap(([id, sizes]) =>
    Object.entries(sizes).map(([size, qty]) => {
      const p = products.find((p) => p.id === id);
      return { id, size, qty, product: p };
    })
  ).filter((item) => item.product && item.qty > 0);

  // ── Selection (NEW) ───────────────────────────────────────────
  // Only ticked lines go to checkout, are priced, and get the coupon discount.
  const selectedItems = cartItems.filter((i) => !unselected.has(lineKey(i.id, i.size)));
  const selectedTotal = selectedItems.reduce((sum, i) => sum + i.product.price * i.qty, 0);
  const selectedCount = selectedItems.reduce((sum, i) => sum + i.qty, 0);
  const allSelected = cartItems.length > 0 && selectedItems.length === cartItems.length;

  const isSelected = (id, size = "default") => !unselected.has(lineKey(id, size));
  const toggleSelect = (id, size = "default") =>
    setUnselected((prev) => unselect(prev, id, size, !prev.has(lineKey(id, size))));
  const setAllSelected = (on) =>
    setUnselected(on ? new Set() : new Set(cartItems.map((i) => lineKey(i.id, i.size))));

  // After an order, remove only the lines that were bought. Un-ticked lines stay.
  const clearOrdered = () => {
    setCart((prev) => {
      const next = {};
      for (const [id, sizes] of Object.entries(prev)) {
        for (const [size, qty] of Object.entries(sizes)) {
          if (unselected.has(lineKey(id, size))) {
            if (!next[id]) next[id] = {};
            next[id][size] = qty;
          }
        }
      }
      return next;
    });
    setCoupon(null);
    setUnselected(new Set());
  };

  // ── Coupon ────────────────────────────────────────────────────
  // The discount is recalculated from the ticked lines, so it follows quantity
  // and selection changes. The server checks the code again when the order is placed.
  const discount = (() => {
    if (!coupon || selectedTotal <= 0) return 0;
    if (selectedTotal < (coupon.minOrder || 0)) return 0;
    const raw = coupon.type === "percent" ? (selectedTotal * coupon.value) / 100 : coupon.value;
    return Math.min(Math.round(raw * 100) / 100, selectedTotal);
  })();

  useEffect(() => {
    try {
      if (coupon) sessionStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
      else sessionStorage.removeItem(COUPON_KEY);
    } catch {
      // Storage blocked: the coupon still works until the page is refreshed
    }
  }, [coupon]);

  const applyCoupon = async (code) => {
    try {
      const data = await validateCoupon(code, selectedTotal);
      if (data.success && data.coupon) {
        setCoupon(data.coupon);
        return { success: true };
      }
      return { success: false, message: data.message || "Coupon not valid" };
    } catch {
      return { success: false, message: "Could not check the coupon. Please try again." };
    }
  };

  const removeCoupon = () => setCoupon(null);

  // ── Orders ────────────────────────────────────────────────────
  const loadOrders = useCallback(async () => {
    if (!userId) { setOrders([]); return; }
    try {
      const data = await getUserOrders(userId);
      if (data.success) setOrders(data.orders || []);
    } catch (e) {
      console.error("Failed to load orders", e);
    }
  }, [userId]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const placeOrder = async (orderData) => {
    const items = cartItems.map(({ id, size, qty, product }) => ({
      id,
      name: product.name,
      price: product.price,
      image: product.image?.[0] || "",
      size,
      quantity: qty,
    }));

    const address = {
      name: orderData.customer?.name || "",
      phone: orderData.customer?.phone || "",
      street: orderData.customer?.address || "",
      city: orderData.customer?.city || "Addis Ababa",
    };

    const amount = cartTotal + 150;

    if (userId) {
      const data = await placeOrderCOD(userId, items, amount, address);
      if (data.success) {
        clearCart();
        await loadOrders();
        return data.order;
      }
    } else {
      const order = {
        id: "MQ" + Date.now().toString().slice(-8),
        date: Date.now(),
        status: "Order Placed",
        items: cartItems.map(({ id, size, qty, product }) => ({
          id, size, qty,
          name: product.name,
          price: product.price,
          image: product.image?.[0] || "",
        })),
        amount: cartTotal + 150,
        ...orderData,
      };
      setOrders((prev) => [order, ...prev]);
      clearCart();
      return order;
    }
  };

  // ── Wishlist ──────────────────────────────────────────────────
  const loadWishlist = useCallback(async () => {
    if (!userId) { setWishlist([]); return; }
    try {
      const data = await getWishlist(userId);
      if (data.success) setWishlist(data.wishlist || []);
    } catch (e) {
      console.error("Failed to load wishlist", e);
    }
  }, [userId]);

  useEffect(() => { loadWishlist(); }, [loadWishlist]);

  const toggleWishlist = async (productId) => {
    if (!userId) return;
    // Optimistic update
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
    try {
      const data = await toggleWishlistAPI(userId, productId);
      if (data.success) setWishlist(data.wishlist);
    } catch (e) {
      // Revert on failure
      loadWishlist();
    }
  };

  const isWishlisted = (productId) => wishlist.includes(productId);

  // ── Auth ──────────────────────────────────────────────────────
  const login = (newToken) => {
    localStorage.setItem(USER_TOKEN_KEY, newToken);
    setToken(newToken);
  };

  const logout = () => {
    localStorage.removeItem(USER_TOKEN_KEY);
    setToken("");
    setCart({});
    setUnselected(new Set()); // NEW
    setCoupon(null);
    setOrders([]);
    setWishlist([]);
  };

  return (
    <ShopContext.Provider
      value={{
        // products
        products,
        productsLoading,
        reloadProducts: loadProducts,
        categories,
        // cart
        cart,
        cartItems,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        clearOrdered, // NEW
        cartCount,
        cartTotal,
        // selection (NEW)
        selectedItems,
        selectedTotal,
        selectedCount,
        allSelected,
        isSelected,
        toggleSelect,
        setAllSelected,
        // coupon
        coupon,
        discount,
        applyCoupon,
        removeCoupon,
        // orders
        orders,
        placeOrder,
        reloadOrders: loadOrders,
        // wishlist
        wishlist,
        toggleWishlist,
        isWishlisted,
        reloadWishlist: loadWishlist,
        // auth
        token,
        userId,
        login,
        logout,
        // misc
        paymentProviders,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
};