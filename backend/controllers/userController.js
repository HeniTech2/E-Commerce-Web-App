import validator from "validator";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID, randomBytes, createHash } from "crypto";
import prisma from "../prismaClient.js";
import { sendContactEmail, sendPasswordResetEmail, passwordResetLink } from "../utils/mailer.js";

const createToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // The admin can also sign in from the public login page. The admin account
    // lives in ADMIN_EMAIL / ADMIN_PASSWORD, not in the User table.
    if (
      process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD &&
      email === process.env.ADMIN_EMAIL &&
      password === process.env.ADMIN_PASSWORD
    ) {
      const adminToken = jwt.sign({ role: "admin", email }, process.env.JWT_SECRET, { expiresIn: "8h" });
      return res.json({ success: true, isAdmin: true, token: adminToken });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.json({ success: false, message: "User doesn't exist" });
    const isMatch = await bcrypt.compare(password, user.password);
    if (isMatch) {
      const token = createToken(user.id);
      res.json({ success: true, token });
    } else {
      res.json({ success: false, message: "Invalid credentials" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.json({ success: false, message: "User already exists" });
    if (!validator.isEmail(email)) return res.json({ success: false, message: "Please enter a valid email" });
    if (password.length < 8) return res.json({ success: false, message: "Password must be at least 8 characters" });
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const user = await prisma.user.create({ data: { name, email, password: hashedPassword } });
    const token = createToken(user.id);
    res.json({ success: true, token });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// ── Fixed: admin JWT now has role + expiry ────────────────────────────────────
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (email === process.env.ADMIN_EMAIL && password === process.env.ADMIN_PASSWORD) {
      const token = jwt.sign(
        { role: "admin", email },
        process.env.JWT_SECRET,
        { expiresIn: "8h" }
      );
      res.json({ success: true, token });
    } else {
      res.json({ success: false, message: "Invalid credentials" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const getProfile = async (req, res) => {
  try {
    const { userId } = req.body;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, createdAt: true },
    });
    if (!user) return res.json({ success: false, message: "User not found" });
    res.json({ success: true, user });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { userId, name, email } = req.body;
    if (!name || !email) return res.json({ success: false, message: "Name and email are required" });
    if (!validator.isEmail(email)) return res.json({ success: false, message: "Please enter a valid email" });

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && existing.id !== userId) {
      return res.json({ success: false, message: "Email already in use" });
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { name, email },
      select: { id: true, name: true, email: true, createdAt: true },
    });
    res.json({ success: true, user });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const changePassword = async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.json({ success: false, message: "All fields are required" });
    if (newPassword.length < 8) return res.json({ success: false, message: "New password must be at least 8 characters" });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.json({ success: false, message: "Current password is incorrect" });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    await prisma.user.update({ where: { id: userId }, data: { password: hashedPassword } });
    res.json({ success: true, message: "Password updated" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const listUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, createdAt: true, wishlist: true, _count: { select: { orders: true } } },
      orderBy: { createdAt: "desc" },
    });
    res.json({ success: true, users });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const contactUs = async (req, res) => {
  try {
    const { name, email, message } = req.body;
    if (!name || !email || !message) return res.json({ success: false, message: "All fields are required" });
    if (!validator.isEmail(email)) return res.json({ success: false, message: "Please enter a valid email" });

    // Always save to the admin Messages inbox first, so nothing is lost if email fails.
    await prisma.message.create({
      data: { name, email, subject: req.body.subject || null, body: message },
    });
    try {
      await sendContactEmail(name, email, message);
    } catch (mailError) {
      console.log("Contact email failed (message is saved in admin inbox):", mailError.message);
    }
    res.json({ success: true, message: "Message sent! We'll get back to you soon." });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Failed to send message. Please try again." });
  }
};

// ── Forgot / reset password ──────────────────────────────────────────────────
// The emailed token is random; only its SHA-256 hash is stored, so a database
// leak cannot be used to reset anyone's password.
const RESET_MINUTES = 30;
const hashToken = (token) => createHash("sha256").update(String(token)).digest("hex");

const forgotPassword = async (req, res) => {
  // Same answer whether or not the email has an account (no account guessing).
  const sameAnswer = { success: true, message: "If an account exists for that email, a reset link is on its way." };
  try {
    const email = String(req.body.email ?? "").trim().toLowerCase();
    if (!validator.isEmail(email)) return res.json({ success: false, message: "Please enter a valid email" });

    const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
    if (!user) return res.json(sameAnswer);

    const token = randomBytes(32).toString("hex");
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: hashToken(token),
        passwordResetExpires: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
      },
    });

    sendPasswordResetEmail(user.email, user.name, passwordResetLink(token), RESET_MINUTES);
    res.json(sameAnswer);
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Could not send the reset link. Please try again." });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || typeof token !== "string") return res.json({ success: false, message: "This reset link is not valid" });
    if (!password || typeof password !== "string" || password.length < 8) {
      return res.json({ success: false, message: "Password must be at least 8 characters" });
    }

    const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10));

    // One atomic update: it only matches an unexpired token, and clears it,
    // so a link can never be used twice.
    const result = await prisma.user.updateMany({
      where: { passwordResetToken: hashToken(token), passwordResetExpires: { gt: new Date() } },
      data: { password: hashedPassword, passwordResetToken: null, passwordResetExpires: null },
    });

    if (result.count === 0) {
      return res.json({ success: false, message: "This reset link is invalid or has expired. Please request a new one." });
    }
    res.json({ success: true, message: "Password updated. You can sign in now." });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Could not reset the password. Please try again." });
  }
};

// ── Saved addresses (stored as a JSON array on the user) ─────────────────────
// Shape matches what Checkout sends: { id, name, phone, street, city, isDefault }
const MAX_ADDRESSES = 5;
const clean = (v, max = 120) => String(v ?? "").trim().slice(0, max);
const readAddresses = (user) => (Array.isArray(user?.addresses) ? user.addresses : []);

const listAddresses = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.body.userId }, select: { addresses: true } });
    if (!user) return res.json({ success: false, message: "User not found" });
    res.json({ success: true, addresses: readAddresses(user) });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const saveAddress = async (req, res) => {
  try {
    const { userId, id, name, phone, street, city, isDefault } = req.body;
    if (!clean(name) || !clean(phone, 30) || !clean(street) || !clean(city)) {
      return res.json({ success: false, message: "Name, phone, street and city are required" });
    }

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { addresses: true } });
    if (!user) return res.json({ success: false, message: "User not found" });

    let list = readAddresses(user);
    const data = { name: clean(name), phone: clean(phone, 30), street: clean(street, 200), city: clean(city) };
    let addressId = id;

    if (id) {
      const index = list.findIndex((a) => a.id === id);
      if (index === -1) return res.json({ success: false, message: "Address not found" });
      list[index] = { ...list[index], ...data };
    } else {
      if (list.length >= MAX_ADDRESSES) {
        return res.json({ success: false, message: `You can save up to ${MAX_ADDRESSES} addresses` });
      }
      addressId = randomUUID();
      list.push({ id: addressId, ...data, isDefault: false });
    }

    // The first address, or one the customer marks as default, becomes the default.
    if (isDefault === true || list.length === 1) {
      list = list.map((a) => ({ ...a, isDefault: a.id === addressId }));
    }

    await prisma.user.update({ where: { id: userId }, data: { addresses: list } });
    res.json({ success: true, addresses: list });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const setDefaultAddress = async (req, res) => {
  try {
    const { userId, id } = req.body;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { addresses: true } });
    if (!user) return res.json({ success: false, message: "User not found" });

    const list = readAddresses(user);
    if (!list.some((a) => a.id === id)) return res.json({ success: false, message: "Address not found" });

    const next = list.map((a) => ({ ...a, isDefault: a.id === id }));
    await prisma.user.update({ where: { id: userId }, data: { addresses: next } });
    res.json({ success: true, addresses: next });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

const removeAddress = async (req, res) => {
  try {
    const { userId, id } = req.body;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { addresses: true } });
    if (!user) return res.json({ success: false, message: "User not found" });

    let list = readAddresses(user).filter((a) => a.id !== id);
    // If the default was removed, promote the first remaining address.
    if (list.length > 0 && !list.some((a) => a.isDefault)) {
      list = list.map((a, i) => ({ ...a, isDefault: i === 0 }));
    }

    await prisma.user.update({ where: { id: userId }, data: { addresses: list } });
    res.json({ success: true, addresses: list });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

export {
  loginUser,
  registerUser,
  adminLogin,
  getProfile,
  updateProfile,
  changePassword,
  listUsers,
  contactUs,
  listAddresses,
  saveAddress,
  setDefaultAddress,
  removeAddress,
  forgotPassword,
  resetPassword,
};