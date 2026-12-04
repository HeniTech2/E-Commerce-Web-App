import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { HiArrowRight } from "react-icons/hi";
import { FaInstagram, FaFacebookF, FaTiktok, FaTelegramPlane, FaYoutube } from "react-icons/fa"; // NEW
import { api } from "../api";
import { cldImage } from "../lib/cloudinary";
import { YunaFlower } from "./YunaLogo";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const DEFAULT_SECTIONS = [
  {
    id: "quick",
    title: "Quick Links",
    links: [
      { id: "home", label: "Home", href: "/" },
      { id: "shop", label: "Shop", href: "/shop" },
      { id: "about", label: "About", href: "/about" },
      { id: "blog", label: "Blog", href: "/blog" },
      { id: "contact", label: "Contact", href: "/contact" },
    ],
  },
  {
    id: "care",
    title: "Customer Care",
    links: [
      { id: "faq", label: "FAQ", href: "/faq" },
      { id: "track", label: "Track Order", href: "/track" },
      { id: "orders", label: "My Orders", href: "/orders" },
      { id: "support", label: "Support", href: "/contact" },
    ],
  },
];

const DEFAULT_BRAND = { logoUrl: "", brandName: "Yuna", logoText: "" };

// Payment methods the shop really supports (see Checkout).
const PAYMENTS = ["Chapa", "telebirr", "CBE", "Cash on Delivery"];

// NEW: social links come from frontend/.env. An icon only shows when its link is set,
// so the footer never points to a fake page.
const SOCIALS = [
  { id: "instagram", label: "Instagram", Icon: FaInstagram, url: import.meta.env.VITE_SOCIAL_INSTAGRAM },
  { id: "facebook", label: "Facebook", Icon: FaFacebookF, url: import.meta.env.VITE_SOCIAL_FACEBOOK },
  { id: "tiktok", label: "TikTok", Icon: FaTiktok, url: import.meta.env.VITE_SOCIAL_TIKTOK },
  { id: "telegram", label: "Telegram", Icon: FaTelegramPlane, url: import.meta.env.VITE_SOCIAL_TELEGRAM },
  { id: "youtube", label: "YouTube", Icon: FaYoutube, url: import.meta.env.VITE_SOCIAL_YOUTUBE },
].filter((s) => s.url);

const Footer = () => {
  const [sections, setSections] = useState(DEFAULT_SECTIONS);
  const [brand, setBrand] = useState(DEFAULT_BRAND);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetch(`${BASE_URL}/api/customizer/footer`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.sections?.length) setSections(d.sections);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`${BASE_URL}/api/customizer/brand`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.brand) setBrand({ ...DEFAULT_BRAND, ...d.brand });
      })
      .catch(() => {});
  }, []);

  // There is no newsletter table yet, so a signup arrives as a message in Admin > Messages.
  const subscribe = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      const data = await api("/api/user/contact", {
        method: "POST",
        body: JSON.stringify({
          name: "Newsletter subscriber",
          email,
          message: "Please add this email to the newsletter.",
        }),
      });
      if (data.success) {
        toast.success("Thanks for subscribing!");
        setEmail("");
      } else {
        toast.error(data.message || "Could not subscribe. Please try again.");
      }
    } catch {
      toast.error("Could not connect to server");
    } finally {
      setSending(false);
    }
  };

  const name = brand.brandName || "Yuna";

  return (
    <footer className="mt-24 bg-ink text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:px-8 lg:grid-cols-4">
        {/* Brand */}
        <div>
          <div className="mb-3 flex items-center gap-2.5">
            {brand.logoUrl ? (
              <img
                src={cldImage(brand.logoUrl, { w: 80, h: 80, crop: "fill" })}
                alt={name}
                className="h-9 w-9 rounded-full border border-white/20 object-cover"
              />
            ) : (
              <YunaFlower size={34} color="#F4B6CB" center="#3B2430" />
            )}
            <span className="font-display text-2xl font-semibold">{name}</span>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-white/60">Style. Beauty. You.</p>

          {/* NEW: Social icons */}
          {SOCIALS.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {SOCIALS.map(({ id, label, Icon, url }) => (
                <a
                  key={id}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/80 transition-colors hover:border-accent hover:bg-primary hover:text-white"
                >
                  <Icon size={15} />
                </a>
              ))}
            </div>
          )}

          <p className="mt-4 text-xs text-white/40">Ayat Adebabay, Addis Ababa · Mon–Sat, 9:00–18:00</p>
        </div>

        {/* Link columns (editable in Admin > Customizer) */}
        <div className="grid grid-cols-2 gap-8 lg:col-span-2">
          {sections.map((section) => (
            <div key={section.id}>
              <h4 className="mb-4 font-display text-base font-semibold">{section.title}</h4>
              <ul className="space-y-2.5 text-sm text-white/60">
                {(section.links || []).map((link) => (
                  <li key={link.id}>
                    <Link to={link.href} className="transition-colors hover:text-accent">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Newsletter */}
        <div>
          <h4 className="mb-2 font-display text-base font-semibold">Join Our Newsletter</h4>
          <p className="mb-4 text-sm text-white/60">Get the latest updates and exclusive offers.</p>
          <form onSubmit={subscribe} className="flex gap-2">
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              aria-label="Email address"
              className="min-w-0 flex-1 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending}
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primaryDark disabled:opacity-60"
            >
              {sending ? "…" : "Subscribe"}
              {!sending && <HiArrowRight size={14} />}
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-5 text-xs text-white/50 md:flex-row md:px-8">
          <p>
            © {new Date().getFullYear()} {name}. All rights reserved.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {PAYMENTS.map((p) => (
              <span
                key={p}
                className="rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-ink2"
              >
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;