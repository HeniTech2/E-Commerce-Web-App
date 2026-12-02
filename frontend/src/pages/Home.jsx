import { useContext, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  HiArrowRight,
  HiOutlineTruck,
  HiOutlineShieldCheck,
  HiOutlineRefresh,
  HiOutlineChatAlt2,
} from "react-icons/hi";
import { ShopContext } from "../context/ShopContext";
import { useStorefrontTheme, SF_DEFAULTS } from "../context/StorefrontThemeContext";
import ProductCard from "../components/ProductCard";
import DynamicSections from "../components/DynamicSections";
import { cldImage, cldSrcSet, cldBgUrl } from "../lib/cloudinary";

const categoryIcons = {
  habesha: "👗",
  women: "👗",
  men: "👔",
  kids: "🧒",
  shoes: "👟",
  jewelry: "💎",
  leather: "👜",
  coffee: "☕",
  home: "🏠",
  beauty: "💄",
  fashion: "🌸",
  accessories: "👜",
  electronics: "🎧",
};

const firstImage = (p) =>
  p ? (Array.isArray(p.image) ? p.image[0] : p.image) : undefined;

// Build section style from theme keys (used by the admin customizer)
const sectionStyle = (bgKey, colorKey, t, fallback = {}) => {
  if (t[bgKey]) {
    return {
      backgroundImage: `url('${cldBgUrl(t[bgKey], 1920)}')`,
      backgroundSize: "cover",
      backgroundPosition: "center",
      ...fallback,
    };
  }
  if (t[colorKey]) return { background: t[colorKey], ...fallback };
  return fallback;
};

const SectionHeader = ({ title }) => (
  <div className="mb-7 flex items-end justify-between">
    <h2 className="font-display text-2xl font-semibold text-ink md:text-3xl">
      {title}
    </h2>
    <Link
      to="/shop"
      className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
    >
      View All <HiArrowRight />
    </Link>
  </div>
);

const FEATURES = [
  { icon: HiOutlineTruck, title: "Free Shipping", text: "On orders over 500 ETB" },
  { icon: HiOutlineShieldCheck, title: "Secure Payment", text: "100% secure checkout" },
  { icon: HiOutlineRefresh, title: "Easy Returns", text: "Hassle-free returns" },
  { icon: HiOutlineChatAlt2, title: "24/7 Support", text: "We're here to help" },
];

const Home = () => {
  const { products, categories, paymentProviders } = useContext(ShopContext);
  const sf = useStorefrontTheme();
  const t = { ...SF_DEFAULTS, ...sf };

  const bestsellers = products.filter((p) => p.bestseller).slice(0, 4);
  const featured = bestsellers.length > 0 ? bestsellers : products.slice(0, 4);

  // Hero photo: admin banner first, then admin hero background, else first product photo
  const heroImage =
    t.heroBannerUrl || t.heroSectionBg || firstImage(products[0]);

  // Category photo = first product photo found in that category
  const categoryCards = useMemo(
    () =>
      categories.map((c) => ({
        ...c,
        image: firstImage(products.find((p) => p.category === c.id && firstImage(p))),
      })),
    [categories, products]
  );

  const promoImage = t.promoImageUrl || firstImage(products[1]) || firstImage(products[0]);

  return (
    <div style={{ fontFamily: t.sfFontFamily || "inherit" }}>
      {/* ── Announcement bar ─────────────────────────────────── */}
      {t.announcementEnabled && t.announcementText && (
        <div
          className="w-full px-4 py-2.5 text-center text-sm font-medium"
          style={{ background: t.announcementBg, color: t.announcementColor }}
        >
          {t.announcementText}
        </div>
      )}

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section style={sectionStyle("heroSectionBg", "heroSectionColor", t)}>
        <div className="mx-auto max-w-7xl px-5 pt-6 md:px-8 md:pt-8">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-blush-gradient shadow-card">
            <div className="grid items-center md:grid-cols-2">
              {/* Text */}
              <div className="relative z-10 px-7 py-12 md:px-14 md:py-20">
                {t.heroBadge && (
                  <span className="chip mb-4">{t.heroBadge}</span>
                )}
                <h1 className="font-display text-4xl font-medium leading-[1.1] text-ink sm:text-5xl md:text-6xl">
                  {t.heroTitle}
                  <br />
                  {t.heroTitleAccent}
                </h1>
                {t.heroSubtitle && (
                  <p className="mt-5 max-w-sm text-base leading-relaxed text-ink2">
                    {t.heroSubtitle}
                  </p>
                )}
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link to="/shop" className="btn-rose">
                    {t.heroPrimaryBtn || "Shop Now"} <HiArrowRight />
                  </Link>
                  <Link to="/about" className="btn-outline-rose">
                    {t.heroSecondaryBtn || "Our story"}
                  </Link>
                </div>
              </div>

              {/* Photo */}
              <div className="relative h-[340px] md:h-full md:min-h-[460px]">
                {heroImage ? (
                  <img
                    src={cldImage(heroImage, { w: 1000, h: 900, crop: "fill", gravity: "auto" })}
                    srcSet={cldSrcSet(heroImage, [600, 900, 1200], { h: undefined, crop: "limit" })}
                    sizes="(min-width: 768px) 50vw, 100vw"
                    alt=""
                    fetchPriority="high"
                    className="absolute inset-0 h-full w-full object-cover md:[mask-image:linear-gradient(to_right,transparent,black_22%)]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-blush2 to-accent/40" />
                )}
                <span className="absolute bottom-8 right-6 font-script text-3xl text-primaryDark drop-shadow-sm md:text-4xl">
                  Live Beautifully <span className="text-primary">♡</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Feature strip ─────────────────────────────────────── */}
      <section>
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-5 py-8 md:grid-cols-4 md:px-8">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primaryLight text-primary">
                <Icon size={22} />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{title}</p>
                <p className="text-xs text-stone">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Shop by Category ──────────────────────────────────── */}
      <section style={sectionStyle("categorySectionBg", "categorySectionColor", t)}>
        <div className="mx-auto max-w-7xl px-5 py-10 md:px-8 md:py-12">
          <SectionHeader title={t.categoryTitle || "Shop by Category"} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 md:gap-4">
            {categoryCards.map((c) => (
              <Link
                key={c.id}
                to={`/shop?cat=${c.id}`}
                className="group overflow-hidden rounded-2xl border border-border bg-white shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-cardHover"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-blush">
                  {c.image ? (
                    <img
                      src={cldImage(c.image, { w: 400, h: 300, crop: "fill" })}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primaryLight to-blush text-5xl">
                      {categoryIcons[c.id] || "🌸"}
                    </div>
                  )}
                </div>
                <p className="py-3 text-center text-sm font-medium text-ink transition-colors group-hover:text-primary">
                  {c.label}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Best Sellers ──────────────────────────────────────── */}
      <section style={sectionStyle("featuredSectionBg", "featuredSectionColor", t)}>
        <div className="mx-auto max-w-7xl px-5 pb-12 pt-4 md:px-8">
          <SectionHeader title={t.featuredTitle || "Best Sellers"} />
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 md:gap-x-6">
            {featured.map((p) => (
              <ProductCard key={p.id || p._id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Promo banner: Get 20% Off ─────────────────────────── */}
      <section>
        <div className="mx-auto max-w-7xl px-5 pb-12 md:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-blush-gradient shadow-card">
            {promoImage && (
              <img
                src={cldImage(promoImage, { w: 900, h: 420, crop: "fill" })}
                alt=""
                loading="lazy"
                className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover md:block md:[mask-image:linear-gradient(to_right,transparent,black_35%)]"
              />
            )}
            <div className="relative z-10 px-7 py-10 md:px-14 md:py-14">
              <h2 className="font-display text-3xl font-semibold text-ink md:text-4xl">
                {t.promoTitle || "Get 20% Off"}
              </h2>
              <p className="mt-2 text-base text-ink2">
                {t.promoSubtitle || "Your First Order"}
              </p>
              <p className="mt-1 text-sm text-stone">
                Use Code:{" "}
                <span className="font-bold tracking-wide text-primary">
                  {t.promoCode || "YUNA20"}
                </span>
              </p>
              <Link to="/shop" className="btn-rose mt-6">
                Shop Now <HiArrowRight />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Custom sections created in Admin Customizer ─────────── */}
      <DynamicSections />

      {/* ── Payment strip ─────────────────────────────────────── */}
      <section
        style={sectionStyle("paymentSectionBg", "paymentSectionColor", t)}
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 md:grid-cols-2 md:px-8">
          <div>
            <span className="chip">Pay your way</span>
            <h2 className="mt-3 font-display text-3xl font-semibold text-ink md:text-4xl">
              Checkout with the wallets and banks you already use.
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-stone">
              telebirr, CBE Birr, Awash Bank and Bank of Abyssinia — pick one at
              checkout and pay in seconds.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {paymentProviders.map((p) => (
              <div
                key={p.id}
                className="flex flex-col gap-2 rounded-2xl border border-border bg-white p-4 shadow-card"
              >
                <span
                  className="font-display text-lg font-semibold"
                  style={{ color: p.color }}
                >
                  {p.name}
                </span>
                <span className="text-xs leading-relaxed text-stone">{p.note}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Newsletter ────────────────────────────────────────── */}
      <section style={sectionStyle("newsletterSectionBg", "newsletterSectionColor", t)}>
        <div className="mx-auto max-w-7xl px-5 py-16 text-center md:px-8">
          <h2 className="mx-auto max-w-xl font-display text-3xl font-semibold text-ink md:text-4xl">
            Get first pick of new arrivals.
          </h2>
          <div className="mx-auto mt-6 flex max-w-md gap-2">
            <input
              type="email"
              placeholder="you@example.com"
              aria-label="Email address"
              className="yuna-input flex-1 !rounded-full !px-5"
            />
            <button type="button" className="btn-rose">
              Join
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;