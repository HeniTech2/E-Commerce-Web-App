// Coupon rules shared by the coupon routes and the order code.
// This file has no imports on purpose, so any file can use it safely.

export const cleanCode = (code) =>
  typeof code === "string" ? code.trim().toUpperCase().replace(/\s+/g, "") : "";

// Works out the discount for a coupon and a cart subtotal. Returns { ok, message, discount }.
export const evaluateCoupon = (coupon, subtotal) => {
  if (!coupon || !coupon.active) return { ok: false, message: "This coupon is not valid" };
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return { ok: false, message: "This coupon has expired" };
  if (coupon.maxUses != null && coupon.uses >= coupon.maxUses) return { ok: false, message: "This coupon has been fully used" };
  if (subtotal < coupon.minOrder) return { ok: false, message: `Spend at least ${coupon.minOrder} to use this coupon` };

  const raw = coupon.type === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;
  const discount = Math.min(Math.round(raw * 100) / 100, subtotal);
  return { ok: true, discount };
};