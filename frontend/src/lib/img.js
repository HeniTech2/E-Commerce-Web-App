// Image helpers. Cloudinary URLs get resized/optimised; any other URL is returned unchanged.
const isCloudinary = (url) => typeof url === "string" && url.includes("res.cloudinary.com") && url.includes("/upload/");

export const optimize = (url, width = 600) => {
  if (!url) return url;
  if (!isCloudinary(url)) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
};

export const srcSet = (url, widths = [300, 600, 900]) => {
  if (!url || !isCloudinary(url)) return undefined;
  return widths.map((w) => `${optimize(url, w)} ${w}w`).join(", ");
};