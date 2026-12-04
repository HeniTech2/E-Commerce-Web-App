// Small helpers shared by the shop, product page, product card and admin form.

// "S, M, L" -> ["S", "M", "L"]
export const parseCsv = (text) =>
  String(text || "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

// Percentage off when the product has an old price higher than its price.
export const discountPercent = (product) => {
  const old = Number(product?.oldPrice);
  const now = Number(product?.price);
  if (!old || !now || old <= now) return 0;
  return Math.round((1 - now / old) * 100);
};

// True when the browser understands the value as a CSS colour ("pink", "#C85A7C").
export const isCssColor = (value) =>
  typeof CSS !== "undefined" && typeof CSS.supports === "function"
    ? CSS.supports("color", value)
    : false;

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

// Clothing sizes in natural order, then numbers, then anything else.
export const sortSizes = (sizes) =>
  [...sizes].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(String(a).toUpperCase());
    const ib = SIZE_ORDER.indexOf(String(b).toUpperCase());
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    const na = parseFloat(a);
    const nb = parseFloat(b);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    return String(a).localeCompare(String(b));
  });

// A cart line is one size plus (optionally) one colour, stored as the single key "M~Pink".
// No colour -> just the size ("M"), so carts saved before colours existed keep working.
export const makeVariant = (size, color) => {
  const sz = size || "default";
  return color ? `${sz}~${color}` : sz;
};

export const splitVariant = (key) => {
  const text = String(key || "default");
  const at = text.indexOf("~");
  if (at === -1) return { size: text || "default", color: "" };
  return { size: text.slice(0, at) || "default", color: text.slice(at + 1) };
};

// " · Size M · Pink" (or "" when there is nothing to show)
export const variantText = (key, sizePrefix = "") => {
  const { size, color } = splitVariant(key);
  return [size !== "default" ? `${sizePrefix}${size}` : "", color]
    .filter(Boolean)
    .map((t) => ` · ${t}`)
    .join("");
};