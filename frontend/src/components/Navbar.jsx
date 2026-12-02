import { useContext, useState, useEffect } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  HiOutlineShoppingBag,
  HiOutlineSearch,
  HiOutlineUser,
  HiOutlineLogout,
  HiOutlineMenu,
  HiX,
  HiOutlineClipboardList,
  HiOutlineHeart,
  HiArrowRight,
} from "react-icons/hi";
import { ShopContext } from "../context/ShopContext";
import { useStorefrontTheme, SF_DEFAULTS } from "../context/StorefrontThemeContext";
import { cldImage } from "../lib/cloudinary";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const DEFAULT_LINKS = [
  { id: "home",    label: "Home",       href: "/",        end: true },
  { id: "shop",    label: "Shop",       href: "/shop" },
  { id: "about",   label: "About",      href: "/about" },
  { id: "contact", label: "Contact",    href: "/contact" },
];

const DEFAULT_BRAND = { logoUrl: "", brandName: "Yuna", logoText: "" };

// Yuna flower mark (used when no logo image is uploaded)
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

const Navbar = () => {
  const { cartCount, wishlist, token, logout } = useContext(ShopContext);
  const sf = useStorefrontTheme();
  const t = { ...SF_DEFAULTS, ...sf };

  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch]     = useState("");
  const [links, setLinks]       = useState(DEFAULT_LINKS);
  const [brand, setBrand]       = useState(DEFAULT_BRAND);
  const navigate = useNavigate();
  const location = useLocation();

  const wishlistCount = wishlist?.length || 0;

  // Yuna palette (admin customizer values still win if they are set)
  const primary       = t.sfPrimaryColor || "#C85A7C";
  const navText       = t.navText        || "#3B2A33";
  const navLinkColor  = t.navLinkColor   || "#3B2A33";
  const navLinkHover  = t.navLinkHover   || primary;

  // Fetch dynamic nav from backend
  useEffect(() => {
    fetch(`${BASE_URL}/api/customizer/nav`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.items?.length) {
          setLinks(
            d.items
              .filter((i) => i.isVisible)
              .map((i) => ({ id: i.id, label: i.label, href: i.href }))
          );
        }
      })
      .catch(() => {});
  }, []);

  // Fetch brand/logo from backend
  useEffect(() => {
    fetch(`${BASE_URL}/api/customizer/brand`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.brand) setBrand({ ...DEFAULT_BRAND, ...d.brand });
      })
      .catch(() => {});
  }, []);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  const submitSearch = (e) => {
    e.preventDefault();
    if (search.trim()) {
      navigate(`/shop?q=${encodeURIComponent(search.trim())}`);
      setSearch("");
      setMenuOpen(false);
    }
  };

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  // ── Logo ──────────────────────────────────────────────────────────────────
  const LogoMark = () => {
    if (brand.logoUrl) {
      return (
        <img
          src={cldImage(brand.logoUrl, { w: 80, h: 80, crop: "fill" })}
          alt={brand.brandName}
          className="w-9 h-9 rounded-full object-cover border border-border"
        />
      );
    }
    return <FlowerMark color={primary} />;
  };

  const iconBtn =
    "relative w-10 h-10 rounded-full flex items-center justify-center hover:bg-blush2 transition-colors";

  const Badge = ({ count, bg }) =>
    count > 0 ? (
      <span
        className="absolute -top-0.5 -right-0.5 text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center"
        style={{ background: bg || primary }}
      >
        {count > 99 ? "99+" : count}
      </span>
    ) : null;

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-5 md:px-8">
          <div className="flex items-center justify-between h-16 md:h-[72px] gap-6">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <LogoMark />
              <span
                className="font-display text-2xl font-semibold tracking-tight"
                style={{ color: navText }}
              >
                {brand.brandName || "Yuna"}
              </span>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden lg:flex items-center gap-7">
              {links.map((l) => (
                <NavLink
                  key={l.id}
                  to={l.href}
                  end={!!l.end}
                  className="relative text-sm font-medium transition-colors"
                  style={({ isActive }) => ({
                    color: isActive ? navLinkHover : navLinkColor,
                  })}
                >
                  {l.label}
                </NavLink>
              ))}
            </nav>

            {/* Desktop right actions */}
            <div className="hidden md:flex items-center gap-1.5 flex-1 justify-end">
              <form
                onSubmit={submitSearch}
                className="flex items-center bg-blush border border-border rounded-full pl-4 pr-1.5 py-1.5 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition max-w-[260px] w-full"
              >
                <HiOutlineSearch className="mr-2 shrink-0 text-stone" size={16} />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search anything..."
                  className="bg-transparent outline-none text-sm flex-1 min-w-0 placeholder:text-stoneLight"
                  style={{ color: navText }}
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="w-7 h-7 rounded-full bg-white text-primary flex items-center justify-center hover:bg-primaryLight transition-colors shrink-0"
                >
                  <HiArrowRight size={14} />
                </button>
              </form>

              {token ? (
                <>
                  <Link to="/orders" className={iconBtn} style={{ color: navLinkColor }} title="My orders">
                    <HiOutlineClipboardList size={20} />
                  </Link>
                  <Link to="/wishlist" className={iconBtn} style={{ color: navLinkColor }} title="Wishlist">
                    <HiOutlineHeart size={20} />
                    <Badge count={wishlistCount} bg="#D4688A" />
                  </Link>
                </>
              ) : null}

              <Link to="/cart" className={iconBtn} style={{ color: navLinkColor }} title="Cart">
                <HiOutlineShoppingBag size={20} />
                <Badge count={cartCount} />
              </Link>

              {token ? (
                <>
                  <Link
                    to="/profile"
                    className="w-10 h-10 rounded-full bg-primaryLight text-primary flex items-center justify-center hover:bg-blush2 transition-colors border border-border"
                    title="Profile"
                  >
                    <HiOutlineUser size={20} />
                  </Link>
                  <button onClick={handleLogout} className={iconBtn} style={{ color: navLinkColor }} title="Sign out">
                    <HiOutlineLogout size={20} />
                  </button>
                </>
              ) : (
                <Link to="/login" className="btn-rose !py-2 !px-5 text-sm ml-1">
                  Sign in
                </Link>
              )}
            </div>

            {/* Mobile right */}
            <div className="flex md:hidden items-center gap-1">
              <Link to="/cart" className={iconBtn} style={{ color: navLinkColor }}>
                <HiOutlineShoppingBag size={22} />
                <Badge count={cartCount} />
              </Link>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className={iconBtn}
                style={{ color: navLinkColor }}
                aria-label={menuOpen ? "Close menu" : "Open menu"}
              >
                {menuOpen ? <HiX size={22} /> : <HiOutlineMenu size={22} />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink/30 md:hidden"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile drawer */}
      <div
        className={`fixed top-16 left-0 right-0 z-30 md:hidden bg-white border-b border-border shadow-dropdown rounded-b-3xl transition-all duration-200 ${
          menuOpen
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 -translate-y-2 pointer-events-none"
        }`}
      >
        <div className="max-w-7xl mx-auto px-5 py-5 flex flex-col gap-1">
          <form
            onSubmit={submitSearch}
            className="flex items-center bg-blush border border-border rounded-full px-4 py-2.5 focus-within:ring-2 focus-within:ring-primary/20 mb-3"
          >
            <HiOutlineSearch className="mr-2 shrink-0 text-stone" size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search anything..."
              className="bg-transparent outline-none text-sm w-full placeholder:text-stoneLight"
            />
          </form>

          {links.map((l) => (
            <NavLink
              key={l.id}
              to={l.href}
              end={!!l.end}
              onClick={() => setMenuOpen(false)}
              className="px-4 py-3 rounded-2xl text-sm font-medium transition-colors"
              style={({ isActive }) => ({
                background: isActive ? "#FBE4EA" : "transparent",
                color: isActive ? navLinkHover : navLinkColor,
              })}
            >
              {l.label}
            </NavLink>
          ))}

          <div className="border-t border-border my-2" />

          {token ? (
            <>
              <Link to="/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium hover:bg-blush transition-colors" style={{ color: navLinkColor }}>
                <HiOutlineUser size={18} /> My profile
              </Link>
              <Link to="/orders" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium hover:bg-blush transition-colors" style={{ color: navLinkColor }}>
                <HiOutlineClipboardList size={18} /> My orders
              </Link>
              <Link to="/wishlist" onClick={() => setMenuOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium hover:bg-blush transition-colors" style={{ color: navLinkColor }}>
                <HiOutlineHeart size={18} /> Wishlist
                {wishlistCount > 0 && (
                  <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-primaryLight text-primary">
                    {wishlistCount}
                  </span>
                )}
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium text-danger hover:bg-red-50 transition-colors w-full text-left"
              >
                <HiOutlineLogout size={18} /> Sign out
              </button>
            </>
          ) : (
            <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-rose mt-1">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </>
  );
};

export default Navbar;