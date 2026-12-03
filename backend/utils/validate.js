import validator from "validator";

// ─────────────────────────────────────────────────────────────────────────────
// Shared input rules for customer-facing data (accounts, contact form, addresses).
// Every check returns an error message for the customer, or null when the value is fine.
// The browser has the same rules in frontend/src/lib/validate.js so users see
// problems before sending; this file is the one that actually protects the server.
// ─────────────────────────────────────────────────────────────────────────────

export const LIMITS = {
  name: { min: 2, max: 60 },
  email: { max: 254 },
  password: { min: 8, maxBytes: 72 }, // bcrypt only reads the first 72 bytes
  street: { min: 3, max: 200 },
  city: { min: 2, max: 80 },
  subject: { max: 150 },
  message: { min: 10, max: 2000 },
};

// ── Cleaning ─────────────────────────────────────────────────────────────────
// Non-strings (objects, arrays, numbers) become "" so they can never reach a database query.

/** One line of text: trims and collapses repeated spaces and line breaks. */
export const cleanLine = (value, max = 200) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

/** Multi-line text: trims and normalises line breaks, keeps paragraphs. */
export const cleanBlock = (value, max = 2000) =>
  typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim().slice(0, max) : "";

/** Emails are compared in lower case so "Sara@x.com" and "sara@x.com" are one account. */
export const normalizeEmail = (value) => (typeof value === "string" ? value.trim().toLowerCase() : "");

// ── Checks ───────────────────────────────────────────────────────────────────

export const emailError = (email) => {
  if (!email) return "Please enter your email";
  if (email.length > LIMITS.email.max || !validator.isEmail(email)) return "Please enter a valid email";
  return null;
};

// Letters from any language (Amharic included), spaces, apostrophes, dots and hyphens.
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s'.-]*$/u;

export const nameError = (name) => {
  if (!name) return "Please enter your name";
  if (name.length < LIMITS.name.min) return `Name must be at least ${LIMITS.name.min} characters`;
  if (name.length > LIMITS.name.max) return `Name must be ${LIMITS.name.max} characters or fewer`;
  if (!NAME_PATTERN.test(name)) return "Name can only contain letters, spaces, apostrophes, dots and hyphens";
  return null;
};

/** Rules for CHOOSING a password (sign up, reset, change). Not used at login, so old accounts still work. */
export const passwordError = (password) => {
  if (typeof password !== "string" || !password) return "Please enter a password";
  if (password.length < LIMITS.password.min) return `Password must be at least ${LIMITS.password.min} characters`;
  if (Buffer.byteLength(password, "utf8") > LIMITS.password.maxBytes) {
    return "That password is too long. Please use a shorter one.";
  }
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) {
    return "Password must include at least one letter and one number";
  }
  return null;
};

/** Accepts 09xx xxx xxx, +251 9xx xxx xxx, (0911) 123-456 and similar: 7 to 15 digits, optional leading +. */
export const phoneError = (phone) => {
  const digits = typeof phone === "string" ? phone.replace(/[\s\-()]/g, "") : "";
  if (!/^\+?\d{7,15}$/.test(digits)) return "Please enter a valid phone number";
  return null;
};

export const streetError = (street) => {
  if (!street) return "Please enter your street address";
  if (street.length < LIMITS.street.min) return "Please enter a fuller street address";
  return null;
};

export const cityError = (city) => {
  if (!city) return "Please enter your city";
  if (city.length < LIMITS.city.min) return "Please enter a valid city";
  return null;
};

export const messageError = (message) => {
  if (!message) return "Please write a message";
  if (message.length < LIMITS.message.min) return `Message must be at least ${LIMITS.message.min} characters`;
  return null;
};