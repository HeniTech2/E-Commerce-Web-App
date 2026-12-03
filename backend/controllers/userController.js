import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomUUID, randomBytes, createHash } from "crypto";
import prisma from "../prismaClient.js";
import { sendContactEmail, sendPasswordResetEmail, passwordResetLink } from "../utils/mailer.js";
import {
  LIMITS,
  cleanLine,
  cleanBlock,
  normalizeEmail,
  emailError,
  nameError,
  passwordError,
  phoneError,
  streetError,
  cityError,
  messageError,
} from "../utils/validate.js";

const createToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

// Never send raw error text (database messages, stack details) to the browser.
const serverError = (res, error, message = "Something went wrong. Please try again.") => {
  console.log(error);
  res.json({ success: false, message });
};

// Prisma's "unique value already exists" error (two people grabbing one email at once).
const isDuplicate = (error) => error?.code === "P2002";

// Emails are matched ignoring case, so older accounts saved as "Sara@x.com" still work.
const findUserByEmail = (email) =>
  prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.json({ success: false, message: "Please enter your email and password" });
    }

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

    // One message for "no such account" and "wrong password", so the login form
    // cannot be used to find out which emails are registered.
    const invalid = { success: false, message: "Invalid email or password" };

    const user = await findUserByEmail(normalizeEmail(email));
    if (!user) return res.json(invalid);

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.json(invalid);

    res.json({ success: true, token: createToken(user.id) });
  } catch (error) {
    serverError(res, error);
  }
};

const registerUser = async (req, res) => {
  try {
    const name = cleanLine(req.body.name, LIMITS.name.max + 1);
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;

    const problem = nameError(name) || emailError(email) || passwordError(password);
    if (problem) return res.json({ success: false, message: problem });

    if (await findUserByEmail(email)) return res.json({ success: false, message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10));
    const user = await prisma.user.create({ data: { name, email, password: hashedPassword } });
    res.json({ success: true, token: createToken(user.id) });
  } catch (error) {
    if (isDuplicate(error)) return res.json({ success: false, message: "User already exists" });
    serverError(res, error);
  }
};

// ── Fixed: admin JWT now has role + expiry ────────────────────────────────────
const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (
      typeof email === "string" &&
      typeof password === "string" &&
      email === process.env.ADMIN_EMAIL &&
      password === process.env.ADMIN_PASSWORD
    ) {
      const token = jwt.sign({ role: "admin", email }, process.env.JWT_SECRET, { expiresIn: "8h" });
      res.json({ success: true, token });
    } else {
      res.json({ success: false, message: "Invalid credentials" });
    }
  } catch (error) {
    serverError(res, error);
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
    serverError(res, error);
  }
};

const updateProfile = async (req, res) => {
  try {
    const { userId } = req.body;
    const name = cleanLine(req.body.name, LIMITS.name.max + 1);
    const email = normalizeEmail(req.body.email);

    const problem = nameError(name) || emailError(email);
    if (problem) return res.json({ success: false, message: problem });

    const existing = await findUserByEmail(email);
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
    if (isDuplicate(error)) return res.json({ success: false, message: "Email already in use" });
    serverError(res, error);
  }
};

const changePassword = async (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== "string" || !currentPassword || typeof newPassword !== "string" || !newPassword) {
      return res.json({ success: false, message: "All fields are required" });
    }

    const problem = passwordError(newPassword);
    if (problem) return res.json({ success: false, message: problem });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.json({ success: false, message: "User not found" });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.json({ success: false, message: "Current password is incorrect" });

    if (currentPassword === newPassword) {
      return res.json({ success: false, message: "New password must be different from the current one" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, await bcrypt.genSalt(10));
    await prisma.user.update({ where: { id: userId }, data: { password: hashedPassword } });
    res.json({ success: true, message: "Password updated" });
  } catch (error) {
    serverError(res, error);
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
    serverError(res, error);
  }
};

const contactUs = async (req, res) => {
  try {
    const name = cleanLine(req.body.name, LIMITS.name.max + 1);
    const email = normalizeEmail(req.body.email);
    const subject = cleanLine(req.body.subject, LIMITS.subject.max);
    const message = cleanBlock(req.body.message, LIMITS.message.max);

    const problem = nameError(name) || emailError(email) || messageError(message);
    if (problem) return res.json({ success: false, message: problem });

    // Always save to the admin Messages inbox first, so nothing is lost if email fails.
    await prisma.message.create({
      data: { name, email, subject: subject || null, body: message },
    });
    try {
      await sendContactEmail(name, email, message);
    } catch (mailError) {
      console.log("Contact email failed (message is saved in admin inbox):", mailError.message);
    }
    res.json({ success: true, message: "Message sent! We'll get back to you soon." });
  } catch (error) {
    serverError(res, error, "Failed to send message. Please try again.");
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
    const email = normalizeEmail(req.body.email);
    const problem = emailError(email);
    if (problem) return res.json({ success: false, message: problem });

    const user = await findUserByEmail(email);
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
    serverError(res, error, "Could not send the reset link. Please try again.");
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || typeof token !== "string") return res.json({ success: false, message: "This reset link is not valid" });

    const problem = passwordError(password);
    if (problem) return res.json({ success: false, message: problem });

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
    serverError(res, error, "Could not reset the password. Please try again.");
  }
};

// ── Saved addresses (stored as a JSON array on the user) ─────────────────────
// Shape matches what Checkout sends: { id, name, phone, street, city, isDefault }
const MAX_ADDRESSES = 5;
const readAddresses = (user) => (Array.isArray(user?.addresses) ? user.addresses : []);

const listAddresses = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.body.userId }, select: { addresses: true } });
    if (!user) return res.json({ success: false, message: "User not found" });
    res.json({ success: true, addresses: readAddresses(user) });
  } catch (error) {
    serverError(res, error);
  }
};

const saveAddress = async (req, res) => {
  try {
    const { userId, id, isDefault } = req.body;
    const data = {
      name: cleanLine(req.body.name, LIMITS.name.max + 1),
      phone: cleanLine(req.body.phone, 30),
      street: cleanLine(req.body.street, LIMITS.street.max),
      city: cleanLine(req.body.city, LIMITS.city.max),
    };

    const problem = nameError(data.name) || phoneError(data.phone) || streetError(data.street) || cityError(data.city);
    if (problem) return res.json({ success: false, message: problem });

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { addresses: true } });
    if (!user) return res.json({ success: false, message: "User not found" });

    let list = readAddresses(user);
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
    serverError(res, error);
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
    serverError(res, error);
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
    serverError(res, error);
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