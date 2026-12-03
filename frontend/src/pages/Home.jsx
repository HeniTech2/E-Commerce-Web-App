import { useContext, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner"; // NEW
import {
  HiArrowRight,
  HiOutlineTruck,
  HiOutlineShieldCheck,
  HiOutlineRefresh,
  HiOutlineSupport,
} from "react-icons/hi";
import { ShopContext } from "../context/ShopContext";
import { api } from "../api"; // NEW
import { useStorefrontTheme, SF_DEFAULTS } from "../context/StorefrontThemeContext";
import ProductCard from "../components/ProductCard";
import DynamicSections from "../components/DynamicSections";
import ProductMarquee from "../components/ProductMarquee";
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

const SectionHeader = ({ title, to = "/shop" }) => (
  <div className="mb-6 flex items-end justify-between">
    <h2 className="font-display text-2xl font-semibold text-ink md:text-[28px]">
      {title}
    </h2>
    <Link
      to={to}
      className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
    >
      View All <HiArrowRight size={14} />
    </Link>
  </div>
);

const FEATURES = [
  { icon: HiOutlineTruck, title: "Free Shipping", text: "On orders over 500 ETB" },
  { icon: HiOutlineShieldCheck, title: "Secure Payment", text: "100% secure checkout" },
  { icon: HiOutlineSupport, title: "24/7 Support", text: "We're here to help" },
  { icon: HiOutlineRefresh, title: "Easy Returns", text: "Hassle-free returns" },
];

const Home = () => {
  // NEW: newsletter signup state
  const [nlEmail, setNlEmail] = useState("");
  const [nlSending, setNlSending] = useState(false);

  // NEW: there is no newsletter table yet, so a signup arrives as a message in Admin > Messages
  const joinNewsletter = async (e) => {
    e.preventDefault();
    if (nlSending) return;
    setNlSending(true);
    try {
      const data = await api("/api/user/contact", {
        method: "POST",
        body: JSON.stringify({
          name: "Newsletter subscriber",
          email: nlEmail,
          message: "Please add this email to the newsletter.",
        }),
      });
      if (data.success) {
        toast.success("Thanks for subscribing!");
        setNlEmail("");
      } else {
        toast.error(data.message || "Could not subscribe. Please try again.");
      }
    } catch {
      toast.error("Could not connect to server");
    } finally {
      setNlSending(false);
    }
  };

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
            {/* soft decorative glows */}
            <span className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-accent/40 blur-3xl" />
            <span className="pointer-events-none absolute -bottom-20 left-1/3 h-52 w-52 rounded-full bg-primary/10 blur-3xl" />

            <div className="grid items-center md:grid-cols-2">
              {/* Text */}
              <div className="relative z-10 px-7 py-12 md:px-14 md:py-20">
                {t.heroBadge && <span className="chip mb-4">{t.heroBadge}</span>}
                <h1 className="font-display text-4xl font-medium leading-[1.1] text-ink sm:text-5xl md:text-[56px]">
                  {t.heroTitle}
                  <br />
                  <span className="italic text-primary">{t.heroTitleAccent}</span>
                </h1>
                {t.heroSubtitle && (
                  <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-ink2">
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
                <span className="absolute right-6 top-8 text-right font-script text-3xl leading-tight text-ink2 drop-shadow-sm md:right-10 md:text-4xl">
                  Live
                  <br />
                  Beautifully <span className="text-primary">♡</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Feature strip (one soft card, like the mockup) ─────── */}
      <section>
        <div className="mx-auto max-w-7xl px-5 py-6 md:px-8">
          <div className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-3xl border border-border bg-white/80 px-5 py-5 shadow-card md:grid-cols-4 md:px-8">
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
        </div>
      </section>

      {/* ── Shop by Category ──────────────────────────────────── */}
      <section style={sectionStyle("categorySectionBg", "categorySectionColor", t)}>
        <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-10">
          <SectionHeader title={t.categoryTitle || "Shop by Category"} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-5">
            {categoryCards.map((c) => (
              <Link
                key={c.id}
                to={`/shop?cat=${c.id}`}
                className="group overflow-hidden rounded-2xl border border-border bg-white p-2 shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-cardHover"
              >
                <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-gradient-to-b from-blush to-blush2">
                  {c.image ? (
                    <img
                      src={cldImage(c.image, { w: 400, h: 500, crop: "fill" })}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-5xl">
                      {categoryIcons[c.id] || "🌸"}
                    </div>
                  )}
                </div>
                <div className="px-1 pb-1 pt-3 text-center">
                  <p className="line-clamp-1 text-sm font-semibold text-ink transition-colors group-hover:text-primary">
                    {c.label}
                  </p>
                  <p className="mt-0.5 flex items-center justify-center gap-1 text-[11px] font-medium text-primary">
                    Shop Now <HiArrowRight size={10} />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Promo banner: Limited Time Offer ──────────────────── */}
      <section>
        <div className="mx-auto max-w-7xl px-5 pb-10 md:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-border bg-blush-gradient shadow-card">
            {promoImage && (
              <img
                src={cldImage(promoImage, { w: 900, h: 420, crop: "fill" })}
                alt=""
                loading="lazy"
                className="absolute inset-y-0 right-0 hidden h-full w-1/2 object-cover md:block md:[mask-image:linear-gradient(to_right,transparent,black_35%)]"
              />
            )}
            <span className="pointer-events-none absolute right-24 top-6 hidden font-script text-3xl text-primary md:block">
              Treat Yourself Today <span>♡</span>
            </span>
            <div className="relative z-10 px-7 py-9 md:px-14 md:py-12">
              <p className="text-xs font-medium text-stone">Limited Time Offer</p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-ink md:text-4xl">
                {t.promoTitle || "Get 20% Off,"}
              </h2>
              <p className="mt-1 text-sm text-ink2">
                {t.promoSubtitle || "On Your First Order"}
              </p>
              <p className="mt-1 text-xs text-stone">
                Use Code:{" "}
                <span className="font-bold tracking-wide text-primary">
                  {t.promoCode || "YUNA20"}
                </span>
              </p>
              <Link to="/shop" className="btn-rose mt-5 !px-6 !py-2.5 text-sm">
                Shop Now <HiArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Best Sellers ──────────────────────────────────────── */}
      <section style={sectionStyle("featuredSectionBg", "featuredSectionColor", t)}>
        <div className="mx-auto max-w-7xl px-5 pb-12 pt-2 md:px-8">
          <SectionHeader title={t.featuredTitle || "Best Sellers"} />
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-4 md:gap-x-6">
            {featured.map((p) => (
              <ProductCard key={p.id || p._id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Product photo marquee ─────────────────────────────── */}
      {t.productMarqueeEnabled && (
        <ProductMarquee
          products={products}
          title={t.productMarqueeTitle || "Just In"}
          subtitle={t.productMarqueeSubtitle || ""}
        />
      )}

      {/* ── Custom sections created in Admin Customizer ─────────── */}
      <DynamicSections />

      {/* ── Payment strip ─────────────────────────────────────── */}
      <section style={sectionStyle("paymentSectionBg", "paymentSectionColor", t)}>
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
          {/* NEW: working signup form */}
          <form onSubmit={joinNewsletter} className="mx-auto mt-6 flex max-w-md gap-2">
            <input
              type="email"
              required
              value={nlEmail}
              onChange={(e) => setNlEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email address"
              className="yuna-input flex-1 !rounded-full !px-5"
            />
            <button type="submit" disabled={nlSending} className="btn-rose">
              {nlSending ? "…" : "Join"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};

export default Home;