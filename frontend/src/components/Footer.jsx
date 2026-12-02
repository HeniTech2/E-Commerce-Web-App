import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { cldImage } from "../lib/cloudinary";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const DEFAULT_SECTIONS = [
  {
    id: "shop",
    title: "Shop",
    links: [
      { id: "all",     label: "All products", href: "/shop" },
      { id: "women",   label: "Women",        href: "/shop?cat=women" },
      { id: "beauty",  label: "Beauty",       href: "/shop?cat=beauty" },
      { id: "home",    label: "Home & Living", href: "/shop?cat=home" },
    ],
  },
  {
    id: "support",
    title: "Support",
    links: [
      { id: "contact", label: "Contact us",     href: "/contact" },
      { id: "orders",  label: "Track an order", href: "/track" },
      { id: "faq",     label: "FAQ",            href: "/faq" },
      { id: "about",   label: "About us",       href: "/about" },
    ],
  },
];

const DEFAULT_BRAND = { logoUrl: "", brandName: "Yuna", logoText: "" };

const FlowerMark = ({ color = "#C85A7C", size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <g fill={color}>
      <ellipse cx="20" cy="9"  rx="5.2" ry="8"   />
      <ellipse cx="20" cy="31" rx="5.2" ry="8"   />
      <ellipse cx="9"  cy="20" rx="8"   ry="5.2" />
      <ellipse cx="31" cy="20" rx="8"   ry="5.2" />
      <ellipse cx="12" cy="12" rx="4.6" ry="7" transform="rotate(-45 12 12)" opacity="0.85" />
      <ellipse cx="28" cy="12" rx="4.6" ry="7" transform="rotate(45 28 12)"  opacity="0.85" />
      <ellipse cx="12" cy="28" rx="4.6" ry="7" transform="rotate(45 12 28)"  opacity="0.85" />
      <ellipse cx="28" cy="28" rx="4.6" ry="7" transform="rotate(-45 28 28)" opacity="0.85" />
    </g>
    <circle cx="20" cy="20" r="4.2" fill="#FBE4EA" />
  </svg>
);

const Footer = () => {
  const [sections, setSections] = useState(DEFAULT_SECTIONS);
  const [brand, setBrand]       = useState(DEFAULT_BRAND);

  // Fetch footer sections
  useEffect(() => {
    fetch(`${BASE_URL}/api/customizer/footer`)
      .then((r) => r.json())
      .then((d) => { if (d.success && d.sections?.length) setSections(d.sections); })
      .catch(() => {});
  }, []);

  // Fetch brand/logo
  useEffect(() => {
    fetch(`${BASE_URL}/api/customizer/brand`)
      .then((r) => r.json())
      .then((d) => { if (d.success && d.brand) setBrand({ ...DEFAULT_BRAND, ...d.brand }); })
      .catch(() => {});
  }, []);

  const FooterLogo = () => {
    if (brand.logoUrl) {
      return (
        <img
          src={cldImage(brand.logoUrl, { w: 80, h: 80, crop: "fill" })}
          alt={brand.brandName}
          className="w-9 h-9 rounded-full object-cover border border-border"
        />
      );
    }
    return <FlowerMark />;
  };

  return (
    <footer className="mt-24 bg-gradient-to-b from-blush to-blush2 border-t border-border">
      <div className="max-w-7xl mx-auto px-5 md:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">

        {/* Brand column */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <FooterLogo />
            <span className="font-display text-2xl font-semibold text-ink">
              {brand.brandName || "Yuna"}
            </span>
          </div>
          <p className="text-stone text-sm leading-relaxed max-w-xs">
            Fashion, beauty and more — all in one place. Thoughtfully picked
            pieces, delivered to your door.
          </p>
          <p className="font-script text-2xl text-primary mt-4">Live Beautifully</p>
        </div>

        {/* Dynamic footer sections */}
        {sections.map((section) => (
          <div key={section.id}>
            <h4 className="font-display text-base font-semibold text-ink mb-4">
              {section.title}
            </h4>
            <ul className="space-y-2.5 text-sm text-stone">
              {(section.links || []).map((link) => (
                <li key={link.id}>
                  <Link to={link.href} className="hover:text-primary transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {/* Payments column */}
        <div>
          <h4 className="font-display text-base font-semibold text-ink mb-4">We accept</h4>
          <div className="flex flex-wrap gap-2">
            {["telebirr", "CBE Birr", "Awash Bank", "BoA"].map((p) => (
              <span
                key={p}
                className="bg-white border border-border rounded-full px-3 py-1 text-xs text-ink2 font-medium"
              >
                {p}
              </span>
            ))}
          </div>
          <p className="text-stone text-xs mt-4">Addis Ababa · Mon–Sat, 9:00–18:00</p>
        </div>
      </div>

      <div className="border-t border-border py-5 text-center text-xs text-stone">
        © {new Date().getFullYear()} {brand.brandName || "Yuna"} — made with care in Addis Ababa
      </div>
    </footer>
  );
};

export default Footer;