// Admin and customer sessions are stored under separate keys so one can never
// overwrite (or be mistaken for) the other.
export const USER_TOKEN_KEY = "marqato_token";
export const ADMIN_TOKEN_KEY = "yuna_admin_token";

export const getUserToken = () => localStorage.getItem(USER_TOKEN_KEY) || "";
export const getAdminToken = () => localStorage.getItem(ADMIN_TOKEN_KEY) || "";

const onAdminPage = () =>
  typeof window !== "undefined" && window.location.pathname.startsWith("/admin");

// The token the current page should send: admin pages use the admin token,
// everything else uses the customer token.
export const activeToken = () => (onAdminPage() ? getAdminToken() : getUserToken());