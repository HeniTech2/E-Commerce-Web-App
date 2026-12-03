import prisma from "../prismaClient.js";
import { cleanCode as clean, evaluateCoupon as evaluate } from "../utils/coupon.js";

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
      coupon: { code: coupon.code, type: coupon.type, value: coupon.value, minOrder: coupon.minOrder },
      discount: result.discount,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// Kept so older browsers do not break. Uses are now counted by the server when an
// order is placed or paid, so this route no longer changes anything.
const redeemCoupon = async (req, res) => {
  res.json({ success: true });
};

export { listCoupons, addCoupon, updateCoupon, removeCoupon, validateCoupon, redeemCoupon };