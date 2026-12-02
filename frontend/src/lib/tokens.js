// Separate storage keys so an admin login and a customer login never overwrite each other.
export const ADMIN_TOKEN_KEY = "yuna_admin_token";
export const USER_TOKEN_KEY = "marqato_token"; // kept as-is so existing customers stay signed in

const read = (key) => {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
};

export const getAdminToken = () => read(ADMIN_TOKEN_KEY);
export const getUserToken = () => read(USER_TOKEN_KEY);

// The token that api.js sends: admin pages use the admin token,
// everything else (the storefront) uses the customer token.
export const activeToken = () => {
  const onAdmin =
    typeof window !== "undefined" && window.location.pathname.startsWith("/admin");
  return onAdmin ? getAdminToken() : getUserToken();
};