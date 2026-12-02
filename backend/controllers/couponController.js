import prisma from "../prismaClient.js";

const clean = (code = "") => String(code).trim().toUpperCase().replace(/\s+/g, "");

// Works out the discount for a coupon and a cart subtotal. Returns { ok, message, discount }.
const evaluate = (coupon, subtotal) => {
  if (!coupon || !coupon.active) return { ok: false, message: "This coupon is not valid" };
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return { ok: false, message: "This coupon has expired" };
  if (coupon.maxUses != null && coupon.uses >= coupon.maxUses) return { ok: false, message: "This coupon has been fully used" };
  if (subtotal < coupon.minOrder) return { ok: false, message: `Spend at least ${coupon.minOrder} to use this coupon` };

  const raw = coupon.type === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;
  const discount = Math.min(Math.round(raw * 100) / 100, subtotal);
  return { ok: true, discount };
};

// Admin
const listCoupons = async (req, res) => {
  try {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
    res.json({ success: true, coupons });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const addCoupon = async (req, res) => {
  try {
    const { code, type, value, minOrder, maxUses, expiresAt, active } = req.body;
    const c = clean(code);
    if (!c) return res.json({ success: false, message: "Coupon code is required" });
    if (!["percent", "fixed"].includes(type)) return res.json({ success: false, message: "Type must be percent or fixed" });
    if (!(Number(value) > 0)) return res.json({ success: false, message: "Value must be greater than 0" });
    if (type === "percent" && Number(value) > 100) return res.json({ success: false, message: "Percent cannot be above 100" });

    const exists = await prisma.coupon.findUnique({ where: { code: c } });
    if (exists) return res.json({ success: false, message: "That coupon code already exists" });

    const coupon = await prisma.coupon.create({
      data: {
        code: c,
        type,
        value: Number(value),
        minOrder: Number(minOrder) || 0,
        maxUses: maxUses === "" || maxUses == null ? null : Number(maxUses),
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        active: active === undefined ? true : !!active,
      },
    });
    res.json({ success: true, coupon });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const updateCoupon = async (req, res) => {
  try {
    const { id, type, value, minOrder, maxUses, expiresAt, active } = req.body;
    if (!id) return res.json({ success: false, message: "id is required" });

    const data = {};
    if (type !== undefined) data.type = type;
    if (value !== undefined) data.value = Number(value);
    if (minOrder !== undefined) data.minOrder = Number(minOrder) || 0;
    if (maxUses !== undefined) data.maxUses = maxUses === "" || maxUses === null ? null : Number(maxUses);
    if (expiresAt !== undefined) data.expiresAt = expiresAt ? new Date(expiresAt) : null;
    if (active !== undefined) data.active = !!active;

    const coupon = await prisma.coupon.update({ where: { id }, data });
    res.json({ success: true, coupon });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const removeCoupon = async (req, res) => {
  try {
    await prisma.coupon.delete({ where: { id: req.body.id } });
    res.json({ success: true, message: "Coupon removed" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Public: check a code against the cart subtotal
const validateCoupon = async (req, res) => {
  try {
    const code = clean(req.body.code);
    const subtotal = Number(req.body.subtotal) || 0;
    if (!code) return res.json({ success: false, message: "Enter a coupon code" });

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    const result = evaluate(coupon, subtotal);
    if (!result.ok) return res.json({ success: false, message: result.message });

    res.json({
      success: true,
      coupon: { code: coupon.code, type: coupon.type, value: coupon.value },
      discount: result.discount,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Customer: count one use after an order is placed
const redeemCoupon = async (req, res) => {
  try {
    const code = clean(req.body.code);
    if (!code) return res.json({ success: false, message: "code is required" });
    await prisma.coupon.update({ where: { code }, data: { uses: { increment: 1 } } });
    res.json({ success: true });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export { listCoupons, addCoupon, updateCoupon, removeCoupon, validateCoupon, redeemCoupon };