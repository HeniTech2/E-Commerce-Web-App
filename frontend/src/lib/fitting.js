// Product logic for the 3D fitting room.
// Decides WHERE on the model each Yuna product belongs, based on its category.

export const SLOT_LABEL = {
  dress: "Dress",
  shawl: "Shawl",
  necklace: "Necklace",
  earrings: "Earrings",
  wrist: "Bracelet",
  bag: "Bag",
  display: "Display",
};

const has = (text, words) => words.some((w) => text.includes(w));

export function getFitSpec(product) {
  // A product can force its own slot later (product.anchor) when you add 3D models.
  const forced = product?.anchor;
  if (forced && SLOT_LABEL[forced]) return forced;

  const cat = String(product?.category || "").toLowerCase();
  const text = `${product?.subCategory || ""} ${product?.name || ""}`.toLowerCase();

  if (cat === "habesha") {
    return has(text, ["shawl", "gabi", "netela", "scarf"]) ? "shawl" : "dress";
  }
  if (cat === "jewelry") {
    if (has(text, ["earring"])) return "earrings";
    if (has(text, ["bracelet", "bangle"])) return "wrist";
    return "necklace";
  }
  if (cat === "leather") {
    return has(text, ["bag", "purse", "satchel", "messenger", "tote"]) ? "bag" : "display";
  }
  // coffee sets, home decor and anything else can't be worn: shown on a pedestal beside the model
  return "display";
}

export function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}