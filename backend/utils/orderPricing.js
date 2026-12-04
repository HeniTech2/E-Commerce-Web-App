import prisma from "../prismaClient.js";
import { nameError, phoneError, streetError } from "./validate.js";
import { cleanCode, evaluateCoupon } from "./coupon.js";

// Delivery fee added to every order. Keep in sync with the "150" shown in the frontend.
export const SHIPPING_FEE = Number(process.env.SHIPPING_FEE ?? 150);

const MAX_LINES = 50;
const MAX_QTY = 99;

// An error that is safe to show to the customer.
export class OrderError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "OrderError";
    this.status = status;
  }
}

// A map pin must be a real place on Earth. Anything else is dropped.
const cleanPin = (lat, lng) => {
  const la = Number(lat);
  const ln = Number(lng);
  if (lat == null || lng == null || lat === "" || lng === "") return null;
  if (!Number.isFinite(la) || !Number.isFinite(ln)) return null;
  if (la < -90 || la > 90 || ln < -180 || ln > 180) return null;
  return { lat: Math.round(la * 1e6) / 1e6, lng: Math.round(ln * 1e6) / 1e6 };
};

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

const parseMaybeJson = (value) => {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

// Validate and clean the delivery address sent by the browser.
export const cleanAddress = (raw) => {
  const a = parseMaybeJson(raw);
  if (!a || typeof a !== "object") {
    throw new OrderError("Please enter your delivery address.");
  }

  const address = {
    name: text(a.name, 100),
    phone: text(a.phone, 20),
    street: text(a.street, 200),
    city: text(a.city, 80) || "Addis Ababa",
  };

  // Same rules as the saved-address form and the browser (see utils/validate.js)
  const problem = nameError(address.name) || phoneError(address.phone) || streetError(address.street);
  if (problem) throw new OrderError(problem);

  const pin = cleanPin(a.lat, a.lng);
  if (pin) {
    address.lat = pin.lat;
    address.lng = pin.lng;
  }
  return address;
};

// Build the order from the DATABASE, never from prices sent by the browser.
// The browser only decides WHICH products, WHICH size and HOW MANY.
export const priceOrder = async (rawItems, rawCouponCode = "") => {
  const list = parseMaybeJson(rawItems);

  if (!Array.isArray(list) || list.length === 0) {
    throw new OrderError("Your cart is empty.");
  }
  if (list.length > MAX_LINES) {
    throw new OrderError("Too many items in one order.");
  }

  // Merge duplicate product+size lines
  const lines = new Map();
  for (const raw of list) {
    const id = typeof raw?.id === "string" ? raw.id : typeof raw?.productId === "string" ? raw.productId : "";
    const quantity = Number(raw?.quantity ?? raw?.qty);
    // The cart sends "M~Pink" (size + colour in one key). A plain "M" still works.
    const variant = text(raw?.size, 80) || "default";
    const at = variant.indexOf("~");
    const size = (at === -1 ? variant : variant.slice(0, at).trim()) || "default";
    const color = at === -1 ? "" : variant.slice(at + 1).trim();

    if (!id || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) {
      throw new OrderError("Invalid item in your cart.");
    }

    const key = `${id}::${size}::${color}`;
    const existing = lines.get(key);
    if (existing) existing.quantity += quantity;
    else lines.set(key, { id, size, color, quantity });
  }

  const ids = [...new Set([...lines.values()].map((l) => l.id))];
  const products = await prisma.product.findMany({ where: { id: { in: ids } } });
  const byId = new Map(products.map((p) => [p.id, p]));

  const items = [];
  const totalPerProduct = new Map();
  let subtotal = 0;

  for (const line of lines.values()) {
    const product = byId.get(line.id);
    if (!product) {
      throw new OrderError("A product in your cart is no longer available. Please refresh your cart.");
    }

    const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
    if (hasSizes && !product.sizes.includes(line.size)) {
      throw new OrderError(`Please choose a valid size for "${product.name}".`);
    }

    // Colour is optional (old carts have none) but, when sent, it must be one of the product's colours.
    let color = "";
    if (line.color) {
      const colors = Array.isArray(product.colors) ? product.colors : [];
      const match = colors.find((c) => String(c).toLowerCase() === line.color.toLowerCase());
      if (!match) {
        throw new OrderError(`Please choose a valid colour for "${product.name}".`);
      }
      color = String(match);
    }

    totalPerProduct.set(product.id, (totalPerProduct.get(product.id) || 0) + line.quantity);

    items.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: Array.isArray(product.image) ? product.image[0] || "" : "",
      size: hasSizes ? line.size : "default",
      ...(color ? { color } : {}),
      quantity: line.quantity,
    });
    subtotal += product.price * line.quantity;
  }

  // Stock check (the real, safe reservation happens later in reserveStock)
  for (const [productId, total] of totalPerProduct) {
    const product = byId.get(productId);
    if (product.stock < total) {
      throw new OrderError(
        product.stock <= 0
          ? `"${product.name}" is sold out.`
          : `Only ${product.stock} of "${product.name}" left in stock.`,
        409
      );
    }
  }

  subtotal = Math.round(subtotal * 100) / 100;

  // Coupon: looked up and calculated here, never trusted from the browser
  let discount = 0;
  let couponCode = "";
  const code = cleanCode(rawCouponCode);
  if (code) {
    const coupon = await prisma.coupon.findUnique({ where: { code } });
    const result = evaluateCoupon(coupon, subtotal);
    if (!result.ok) throw new OrderError(result.message);
    discount = result.discount;
    couponCode = coupon.code;
  }

  const amount = Math.round((subtotal - discount + SHIPPING_FEE) * 100) / 100;

  return { items, subtotal, discount, couponCode, amount };
};

// Count one use of a coupon inside the order transaction (Cash on Delivery).
// The "lt" condition makes this safe when two customers use the last use together.
export const reserveCoupon = async (tx, code) => {
  if (!code) return;
  const coupon = await tx.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.active) throw new OrderError("This coupon is not valid any more.", 409);

  const where = coupon.maxUses == null ? { id: coupon.id } : { id: coupon.id, uses: { lt: coupon.maxUses } };
  const result = await tx.coupon.updateMany({ where, data: { uses: { increment: 1 } } });
  if (result.count === 0) throw new OrderError("This coupon has been fully used.", 409);
};

// Count a use when an order is confirmed later (CBE approved, Chapa paid).
// The price was already agreed with the customer, so this never fails the order.
export const countCouponUse = async (db, code) => {
  if (!code) return;
  await db.coupon.updateMany({ where: { code }, data: { uses: { increment: 1 } } });
};

// Take stock inside a database transaction. The "gte" condition makes this safe
// when two customers buy the last item at the same moment: only one can win.
export const reserveStock = async (tx, items) => {
  for (const item of Array.isArray(items) ? items : []) {
    const productId = item.id || item.productId;
    const quantity = Number(item.quantity || item.qty || 1);
    if (!productId) continue;

    const result = await tx.product.updateMany({
      where: { id: productId, stock: { gte: quantity } },
      data: { stock: { decrement: quantity } },
    });

    if (result.count === 0) {
      throw new OrderError(`"${item.name || "An item"}" just sold out or does not have enough stock.`, 409);
    }
  }
};