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
import { ShopContext, currency } from "../context/ShopContext";
import { api } from "../api"; // NEW
import { useStorefrontTheme, SF_DEFAULTS } from "../context/StorefrontThemeContext";
import ProductCard from "../components/ProductCard";
import DynamicSections from "../components/DynamicSections";
import ProductMarquee from "../components/ProductMarquee";
import HeroSlider from "../components/HeroSlider"; // NEW
import ScrollStory from "../components/ScrollStory"; // NEW
import { cldImage, cldBgUrl } from "../lib/cloudinary";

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

  // NEW: hero slides. Slide 1 is the hero you edit in Admin; the next slides
  // feature up to 3 products that have a photo (best sellers first).
  const heroSlides = useMemo(() => {
    const first = {
      id: "hero-main",
      badge: t.heroBadge,
      title: t.heroTitle,
      accent: t.heroTitleAccent,
      subtitle: t.heroSubtitle,
      image: heroImage,
      primary: { label: t.heroPrimaryBtn || "Shop Now", to: "/shop" },
      secondary: { label: t.heroSecondaryBtn || "Our story", to: "/about" },
    };

    const withPhoto = (list) => list.filter((p) => firstImage(p));
    const picks = withPhoto(products.filter((p) => p.bestseller));
    const extra = withPhoto(products).filter((p) => !picks.includes(p));
    const featuredSlides = [...picks, ...extra].slice(0, 3).map((p) => {
      const pid = p.id || p._id;
      const price = Number(p.price);
      return {
        id: `hero-${pid}`,
        badge: p.bestseller ? "Best Seller" : "New Arrival",
        title: p.name,
        accent: Number.isFinite(price) ? `${currency} ${price.toLocaleString()}` : "",
        subtitle: p.description
          ? String(p.description).length > 110
            ? `${String(p.description).slice(0, 110).trim()}…`
            : String(p.description)
          : "",
        image: firstImage(p),
        primary: { label: "View Product", to: `/product/${pid}` },
        secondary: { label: "Shop All", to: "/shop" },
      };
    });

    return [first, ...featuredSlides];
  }, [t.heroBadge, t.heroTitle, t.heroTitleAccent, t.heroSubtitle, t.heroPrimaryBtn, t.heroSecondaryBtn, heroImage, products]);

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
          {/* NEW: slider (arrows, 1 / N counter, autoplay) */}
          <HeroSlider slides={heroSlides} />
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
      {/* NEW: scroll-driven walk through the collection */}
      <ScrollStory products={featured.length >= 2 ? [...featured, ...products] : products} />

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