// Backwards-compatible image helpers.
// Home.jsx and Product.jsx import { optimize, srcSet } from "../lib/img".
// Both now run through Cloudinary (f_auto, q_auto, resized).
// Non-Cloudinary URLs are returned unchanged.

import { cldImage, cldSrcSet, isCloudinary } from "./cloudinary";

/**
 * optimize(url, 900) -> Cloudinary URL resized to max 900px wide,
 * best format and automatic quality.
 */
export const optimize = (url, width) => {
  if (!url) return "";
  return cldImage(url, width ? { w: width, crop: "limit" } : {});
};

/**
 * srcSet(url) or srcSet(url, [600, 900, 1400])
 * -> "url 600w, url 900w, ..." (undefined for non-Cloudinary URLs)
 */
export const srcSet = (url, widths = [400, 800, 1200, 1600]) => {
  if (!url || !isCloudinary(url)) return undefined;
  return cldSrcSet(url, widths, { crop: "limit" });
};