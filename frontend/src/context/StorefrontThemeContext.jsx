import { createContext, useContext, useEffect, useState } from "react";
import { getAdminSettings } from "../api";

const StorefrontThemeContext = createContext({});

export const SF_DEFAULTS = {
  // global background
  storefrontBgUrl: "",
  storefrontBgOverlay: 0.35,
  // colors & fonts
  sfPrimaryColor: "#C85A7C",
  sfFontFamily: "Inter",
  // announcement bar
  announcementEnabled: false,
  announcementText: "Get 20% off your first order — use code YUNA20",
  announcementBg: "#C85A7C",
  announcementColor: "#FFFFFF",
  // ── Scrolling marquee bar (site-wide, above the navbar) ──
  marqueeEnabled: true,
  marqueeText:
    "Flat ETB 150 delivery\n7-day easy exchange\nPay with Chapa, telebirr, CBE or cash on delivery\nNew arrivals every week",
  marqueeBg: "#3B2430",
  marqueeColor: "#FFFFFF",
  // ── Product photo marquee (home page) ──
  productMarqueeEnabled: true,
  productMarqueeTitle: "Just In",
  productMarqueeSubtitle: "Fresh picks from the shop",
  // hero
  heroTitle: "Discover Your",
  heroTitleAccent: "Perfect Style",
  heroSubtitle: "Fashion, beauty and more — all in one place.",
  heroBadge: "",
  heroPrimaryBtn: "Shop Now",
  heroSecondaryBtn: "Our story",
  heroBannerUrl: "",
  // sections
  featuredTitle: "Best Sellers",
  categoryTitle: "Shop by Category",

  // ── Navbar ───────────────────────────────────────────────
  navBg: "#FFFFFF",
  navText: "#3B2A33",
  navLinkColor: "#3B2A33",
  navLinkHover: "#C85A7C",

  // ── Per-section backgrounds ──────────────────────────────
  heroSectionBg: "",
  heroSectionColor: "",
  categorySectionBg: "",
  categorySectionColor: "",
  featuredSectionBg: "",
  featuredSectionColor: "",
  paymentSectionBg: "",
  paymentSectionColor: "",
  newsletterSectionBg: "",
  newsletterSectionColor: "",
};

// Old Marqato (indigo) defaults. If the database or the browser cache still
// holds one of these exact values, it is treated as "not customised" so the
// new Yuna default is used instead. Anything the admin really changed is kept.
const LEGACY_DEFAULTS = {
  sfPrimaryColor: ["#4F46E5"],
  announcementBg: ["#4F46E5"],
  announcementText: ["Free shipping on orders over 500 ETB 🎉"],
  navText: ["#1C1917"],
  navLinkColor: ["#1C1917"],
  navLinkHover: ["#4F46E5"],
  heroTitle: ["Everything from the market,"],
  heroTitleAccent: ["nothing like the market."],
  heroSubtitle: [
    "Hand-picked goods from Merkato's stalls — habesha wear, coffee ceremony sets, jewelry and leatherwork — shipped across Ethiopia and beyond.",
  ],
  heroBadge: ["Addis Ababa · New for 2026"],
  heroPrimaryBtn: ["Browse products"],
  featuredTitle: ["Best pickings this week"],
  categoryTitle: ["Browse by category"],
};

const stripLegacy = (settings = {}) => {
  const clean = { ...settings };
  Object.entries(LEGACY_DEFAULTS).forEach(([key, oldValues]) => {
    const current = clean[key];
    if (
      typeof current === "string" &&
      oldValues.some((v) => v.toLowerCase() === current.toLowerCase())
    ) {
      delete clean[key];
    }
  });
  return clean;
};

// The last settings are remembered in the browser, so the shop shows your own
// colours and hero text immediately instead of flashing the defaults first.
const THEME_CACHE_KEY = "marqato_theme_cache_v2";

const readThemeCache = () => {
  try {
    const raw = localStorage.getItem(THEME_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
};

const buildTheme = (rawSettings) => {
  const settings = stripLegacy(rawSettings);
  return {
    ...SF_DEFAULTS,
    ...settings,
    storefrontBgOverlay: parseFloat(
      settings.storefrontBgOverlay ?? SF_DEFAULTS.storefrontBgOverlay
    ),
    announcementEnabled:
      settings.announcementEnabled === "true" ||
      settings.announcementEnabled === true,
    // these two default to ON unless the admin switched them off
    marqueeEnabled:
      settings.marqueeEnabled !== "false" && settings.marqueeEnabled !== false,
    productMarqueeEnabled:
      settings.productMarqueeEnabled !== "false" &&
      settings.productMarqueeEnabled !== false,
  };
};

export const StorefrontThemeProvider = ({ children }) => {
  const [sfTheme, setSfTheme] = useState(() => {
    const cached = readThemeCache();
    return cached ? buildTheme(cached) : SF_DEFAULTS;
  });

  useEffect(() => {
    getAdminSettings()
      .then((data) => {
        if (data.success && data.settings) {
          setSfTheme(buildTheme(data.settings));
          try {
            localStorage.setItem(THEME_CACHE_KEY, JSON.stringify(data.settings));
          } catch {
            // Storage full or blocked — fine, we just skip the cache
          }
        }
      })
      .catch(() => {});
  }, []);

  return (
    <StorefrontThemeContext.Provider value={sfTheme}>
      {children}
    </StorefrontThemeContext.Provider>
  );
};

export const useStorefrontTheme = () => useContext(StorefrontThemeContext);