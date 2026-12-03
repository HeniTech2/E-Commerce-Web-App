// ─────────────────────────────────────────────────────────────────────────────
// Form rules. These mirror backend/utils/validate.js so customers see a problem
// before anything is sent. The server checks everything again, so keep both
// files in step when you change a rule.
// Every check returns an error message, or null when the value is fine.
// ─────────────────────────────────────────────────────────────────────────────

export const LIMITS = {
  name: { min: 2, max: 60 },
  email: { max: 254 },
  password: { min: 8, maxBytes: 72 },
  street: { min: 3, max: 200 },
  city: { min: 2, max: 80 },
  message: { min: 10, max: 2000 },
};

/** Trim and collapse repeated spaces. */
export const cleanLine = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

export const normalizeEmail = (value) => String(value ?? "").trim().toLowerCase();

export const emailError = (email) => {
  if (!email) return "Please enter your email";
  // Deliberately simple: the server does the strict check.
  if (email.length > LIMITS.email.max || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return "Please enter a valid email";
  }
  return null;
};

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s'.-]*$/u;

export const nameError = (name) => {
  if (!name) return "Please enter your name";
  if (name.length < LIMITS.name.min) return `Name must be at least ${LIMITS.name.min} characters`;
  if (name.length > LIMITS.name.max) return `Name must be ${LIMITS.name.max} characters or fewer`;
  if (!NAME_PATTERN.test(name)) return "Name can only contain letters, spaces, apostrophes, dots and hyphens";
  return null;
};

/** Rules for CHOOSING a password (sign up, reset, change). Not used at login. */
export const passwordError = (password) => {
  if (!password) return "Please enter a password";
  if (password.length < LIMITS.password.min) return `Password must be at least ${LIMITS.password.min} characters`;
  if (new TextEncoder().encode(password).length > LIMITS.password.maxBytes) {
    return "That password is too long. Please use a shorter one.";
  }
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) {
    return "Password must include at least one letter and one number";
  }
  return null;
};

export const PASSWORD_HINT = "At least 8 characters, with a letter and a number.";

export const phoneError = (phone) => {
  const digits = String(phone ?? "").replace(/[\s\-()]/g, "");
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
  const text = String(message ?? "").trim();
  if (!text) return "Please write a message";
  if (text.length < LIMITS.message.min) return `Message must be at least ${LIMITS.message.min} characters`;
  return null;
};

/** Checks name, phone, street and city together (Checkout and saved addresses). */
export const addressError = ({ name, phone, street, city }) =>
  nameError(cleanLine(name)) ||
  phoneError(phone) ||
  streetError(cleanLine(street)) ||
  cityError(cleanLine(city));