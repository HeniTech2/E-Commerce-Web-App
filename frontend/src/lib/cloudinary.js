// Cloudinary delivery helpers — every image and video on the site goes through here.
// Uploads already land on Cloudinary (backend/middleware/multer.js). These helpers
// rewrite the saved URL so the CDN serves the smallest, fastest version:
//   images → right size, best format (avif/webp/jpg), automatic quality
//   videos → best codec/format for the browser, automatic quality, optional width
// Non-Cloudinary URLs are returned unchanged.

const MARKER = "/upload/";
const EXT_RE = /\.(jpg|jpeg|png|webp|jfif|gif|avif|mp4|mov|avi|webm|mkv)$/i;
const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "";

export const isCloudinary = (url) =>
  typeof url === "string" &&
  url.includes("res.cloudinary.com") &&
  url.includes(MARKER);

// Insert a transformation string right after "/upload/".
const withTransform = (url, transform, { stripExt = true } = {}) => {
  if (!isCloudinary(url)) return url;

  const [head, ...rest] = url.split(MARKER);
  const tail = rest.join(MARKER);

  // Already optimised, leave it alone.
  if (tail.startsWith("f_auto") || tail.includes("/f_auto")) return url;

  const cleanTail = stripExt ? tail.replace(EXT_RE, "") : tail;
  return `${head}${MARKER}${transform}/${cleanTail}`;
};

/**
 * Optimised image URL.
 * cldImage(url, { w: 600, h: 750, crop: "fill" })
 *  - w / h   : pixel size (omit for original aspect)
 *  - crop    : "fill" (default when w+h), "limit", "fit", "thumb"
 *  - gravity : "auto" (default), "face", "center"
 *  - q       : "auto" (default), "auto:good", "auto:eco", or a number
 */
export const cldImage = (
  url,
  { w, h, crop, gravity = "auto", q = "auto", dpr } = {}
) => {
  if (!url) return "";
  const parts = ["f_auto", `q_${q}`];
  if (dpr) parts.push(`dpr_${dpr}`);
  if (w) parts.push(`w_${w}`);
  if (h) parts.push(`h_${h}`);
  if (w || h) parts.push(`c_${crop || (w && h ? "fill" : "limit")}`);
  if (w && h && (crop === undefined || crop === "fill" || crop === "thumb")) {
    parts.push(`g_${gravity}`);
  }
  return withTransform(url, parts.join(","));
};

/** srcSet string for responsive <img>. cldSrcSet(url, [320, 640, 960]) */
export const cldSrcSet = (url, widths = [320, 640, 960, 1280], opts = {}) => {
  if (!isCloudinary(url)) return undefined;
  return widths
    .map((w) => `${cldImage(url, { ...opts, w })} ${w}w`)
    .join(", ");
};

/** Large background image (CSS background-image). Returns the plain URL string. */
export const cldBgUrl = (url, w = 1920) =>
  url ? cldImage(url, { w, crop: "limit", q: "auto:good" }) : "";

/** Tiny blurred placeholder (use while the real image loads). */
export const cldBlur = (url) =>
  isCloudinary(url)
    ? withTransform(url, "f_auto,q_10,w_30,e_blur:800")
    : url || "";

/**
 * Optimised video URL (best codec per browser, auto quality).
 * cldVideo(url, { w: 1280 })               → normal playback
 * cldVideo(url, { w: 400, q: "auto:low" }) → small admin previews
 */
export const cldVideo = (url, { w, q = "auto" } = {}) => {
  if (!url) return "";
  const parts = ["f_auto", `q_${q}`];
  if (w) parts.push(`w_${w}`, "c_limit");
  return withTransform(url, parts.join(","));
};

/** Poster frame (jpg) taken from a Cloudinary video. */
export const cldPoster = (url, { w = 1280, second = 0 } = {}) => {
  if (!isCloudinary(url)) return undefined;
  const [head, ...rest] = url.split(MARKER);
  const publicId = rest.join(MARKER).replace(EXT_RE, "");
  return `${head}${MARKER}so_${second},f_jpg,q_auto,w_${w},c_limit/${publicId}.jpg`;
};

/**
 * Static site images (design hero, category tiles, banners) referenced by
 * Cloudinary public ID, e.g. cldAsset("marqato/site/hero", { w: 1600 }).
 * Needs VITE_CLOUDINARY_CLOUD_NAME in frontend/.env. Returns "" when missing,
 * so the UI can fall back to a blush gradient instead of a broken image.
 */
export const cldAsset = (publicId, opts = {}) => {
  if (!publicId || !CLOUD_NAME) return "";
  const base = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${publicId}`;
  return cldImage(base, opts);
};

/** True when the URL points to a video. */
export const isVideoUrl = (url) =>
  typeof url === "string" &&
  (url.includes("/video/upload/") || /\.(mp4|mov|avi|webm|mkv)$/i.test(url));