import { useContext, useState, useEffect, useRef } from "react";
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
  HiOutlineBell, // NEW
  HiChevronDown,
} from "react-icons/hi";
import { ShopContext, categories } from "../context/ShopContext";
import { useStorefrontTheme, SF_DEFAULTS } from "../context/StorefrontThemeContext";
import { getUnreadCount } from "../api"; // NEW
import { cldImage } from "../lib/cloudinary";
import { YunaFlower } from "./YunaLogo";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const DEFAULT_LINKS = [
  { id: "home", label: "Home", href: "/", end: true },
  { id: "shop", label: "Shop", href: "/shop" },
  { id: "fitting", label: "Fitting Room", href: "/fitting-room" }, // NEW (fitting room)
  { id: "about", label: "About", href: "/about" },
  { id: "blog", label: "Blog", href: "/blog" }, // NEW
  { id: "videos", label: "Videos", href: "/videos" }, // NEW
  { id: "contact", label: "Contact", href: "/contact" },
];

const DEFAULT_BRAND = { logoUrl: "", brandName: "Yuna", logoText: "" };

const Navbar = () => {
  const { cartCount, wishlist, token, logout } = useContext(ShopContext);
  const sf = useStorefrontTheme();
  const t = { ...SF_DEFAULTS, ...sf };

  const [menuOpen, setMenuOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [links, setLinks] = useState(DEFAULT_LINKS);
  const [brand, setBrand] = useState(DEFAULT_BRAND);
  const [unread, setUnread] = useState(0); // NEW: unread notifications for the bell
  const catRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const wishlistCount = wishlist?.length || 0;

  const primary = t.sfPrimaryColor || "#D6618A";
  const navText = t.navText || "#3B2430";
  const navLinkColor = t.navLinkColor || "#3B2430";
  const navLinkHover = t.navLinkHover || primary;

  // Dynamic nav links from the backend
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

  // Brand / logo from the backend
  useEffect(() => {
    fetch(`${BASE_URL}/api/customizer/brand`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.brand) setBrand({ ...DEFAULT_BRAND, ...d.brand });
      })
      .catch(() => {});
  }, []);

  // NEW: unread notification count — on login, on every page change, and every 60 seconds
  useEffect(() => {
    if (!token) {
      setUnread(0);
      return undefined;
    }

    const loadUnread = () => {
      getUnreadCount()
        .then((d) => {
          if (d.success) setUnread(d.unread || 0);
        })
        .catch(() => {});
    };

    loadUnread();
    const timer = setInterval(loadUnread, 60000);
    return () => clearInterval(timer);
  }, [token, location.pathname]);

  useEffect(() => {
    setMenuOpen(false);
    setCatOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  // Close the Categories dropdown when clicking outside
  useEffect(() => {
    const onClick = (e) => {
      if (catRef.current && !catRef.current.contains(e.target)) setCatOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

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

  const brandName = brand.brandName || "Yuna";

  const LogoMark = () =>
    brand.logoUrl ? (
      <img
        src={cldImage(brand.logoUrl, { w: 80, h: 80, crop: "fill" })}
        alt={brandName}
        className="h-9 w-9 rounded-full border border-border object-cover"
      />
    ) : (
      <YunaFlower size={34} color={primary} />
    );

  const iconBtn =
    "relative flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-blush2";

  const Badge = ({ count }) =>
    count > 0 ? (
      <span
        className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
        style={{ background: primary }}
      >
        {count > 99 ? "99+" : count}
      </span>
    ) : null;

  // Underline style for the active link (like "Home" in the mockup)
  const desktopLinkClass = "relative py-1 text-[13px] font-medium transition-colors";
  const desktopLinkStyle = ({ isActive }) => ({
    color: isActive ? navLinkHover : navLinkColor,
    boxShadow: isActive ? `inset 0 -2px 0 ${navLinkHover}` : "none",
  });

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-white/85 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-5 md:px-8">
          <div className="flex h-16 items-center justify-between gap-5 md:h-[72px]">
            {/* Logo */}
            <Link to="/" className="flex shrink-0 items-center gap-2">
              <LogoMark />
              <span
                className="font-display text-2xl font-semibold tracking-tight"
                style={{ color: navText }}
              >
                {brandName}
              </span>
            </Link>

            {/* Desktop links */}
            <nav className="hidden items-center gap-6 lg:flex">
              {links.map((l, idx) => (
                <span key={l.id} className="contents">
                  <NavLink
                    to={l.href}
                    end={!!l.end}
                    className={desktopLinkClass}
                    style={desktopLinkStyle}
                  >
                    {l.label}
                  </NavLink>

                  {/* Categories dropdown goes right after "Shop" */}
                  {l.href === "/shop" && (
                    <div className="relative" ref={catRef}>
                      <button
                        type="button"
                        onClick={() => setCatOpen((v) => !v)}
                        className="flex items-center gap-0.5 py-1 text-[13px] font-medium transition-colors hover:text-primary"
                        style={{ color: catOpen ? navLinkHover : navLinkColor }}
                        aria-haspopup="true"
                        aria-expanded={catOpen}
                      >
                        Categories
                        <HiChevronDown
                          size={14}
                          className={`transition-transform ${catOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                      {catOpen && (
                        <div className="absolute left-1/2 top-full z-50 mt-3 w-56 -translate-x-1/2 rounded-2xl border border-border bg-white p-2 shadow-dropdown">
                          {categories.map((c) => (
                            <Link
                              key={c.id}
                              to={`/shop?cat=${c.id}`}
                              className="block rounded-xl px-3 py-2 text-sm text-ink2 transition-colors hover:bg-primaryLight hover:text-primary"
                            >
                              {c.label}
                            </Link>
                          ))}
                          <Link
                            to="/shop"
                            className="mt-1 block rounded-xl border-t border-border px-3 pb-2 pt-3 text-sm font-semibold text-primary"
                          >
                            View all products
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </span>
              ))}
            </nav>

            {/* Desktop right side */}
            <div className="hidden flex-1 items-center justify-end gap-1.5 md:flex">
              <form
                onSubmit={submitSearch}
                className="flex w-full max-w-[250px] items-center rounded-full border border-border bg-blush py-2 pl-4 pr-3 transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
              >
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search for products..."
                  className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-stoneLight"
                  style={{ color: navText }}
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="ml-2 shrink-0 text-stone transition-colors hover:text-primary"
                >
                  <HiOutlineSearch size={16} />
                </button>
              </form>

              {token && (
                <Link to="/orders" className={iconBtn} style={{ color: navLinkColor }} title="My orders">
                  <HiOutlineClipboardList size={20} />
                </Link>
              )}

              {/* NEW: notification bell */}
              {token && (
                <Link
                  to="/profile?tab=notifications"
                  className={iconBtn}
                  style={{ color: navLinkColor }}
                  title="Notifications"
                >
                  <HiOutlineBell size={20} />
                  <Badge count={unread} />
                </Link>
              )}

              <Link to="/wishlist" className={iconBtn} style={{ color: navLinkColor }} title="Wishlist">
                <HiOutlineHeart size={20} />
                <Badge count={wishlistCount} />
              </Link>

              <Link to="/cart" className={iconBtn} style={{ color: navLinkColor }} title="Cart">
                <HiOutlineShoppingBag size={20} />
                <Badge count={cartCount} />
              </Link>

              {token ? (
                <>
                  <Link
                    to="/profile"
                    className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-accent to-primary text-white shadow-soft transition hover:brightness-105"
                    title="Profile"
                  >
                    <HiOutlineUser size={19} />
                  </Link>
                  <button
                    onClick={handleLogout}
                    className={iconBtn}
                    style={{ color: navLinkColor }}
                    title="Sign out"
                  >
                    <HiOutlineLogout size={20} />
                  </button>
                </>
              ) : (
                <Link to="/login" className="btn-rose ml-1 !px-5 !py-2 text-sm">
                  Sign in
                </Link>
              )}
            </div>

            {/* Mobile right side */}
            <div className="flex items-center gap-1 md:hidden">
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
        className={`fixed left-0 right-0 top-16 z-30 max-h-[80vh] overflow-y-auto rounded-b-3xl border-b border-border bg-white shadow-dropdown transition-all duration-200 md:hidden ${
          menuOpen
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-2 opacity-0"
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-5">
          <form
            onSubmit={submitSearch}
            className="mb-3 flex items-center rounded-full border border-border bg-blush px-4 py-2.5 focus-within:ring-2 focus-within:ring-primary/20"
          >
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search for products..."
              className="w-full bg-transparent text-sm outline-none placeholder:text-stoneLight"
            />
            <HiOutlineSearch className="ml-2 shrink-0 text-stone" size={16} />
          </form>

          {links.map((l) => (
            <NavLink
              key={l.id}
              to={l.href}
              end={!!l.end}
              onClick={() => setMenuOpen(false)}
              className="rounded-2xl px-4 py-3 text-sm font-medium transition-colors"
              style={({ isActive }) => ({
                background: isActive ? "#FDEAF1" : "transparent",
                color: isActive ? navLinkHover : navLinkColor,
              })}
            >
              {l.label}
            </NavLink>
          ))}

          <p className="px-4 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-stone">
            Categories
          </p>
          {categories.map((c) => (
            <Link
              key={c.id}
              to={`/shop?cat=${c.id}`}
              onClick={() => setMenuOpen(false)}
              className="rounded-2xl px-4 py-2.5 text-sm text-ink2 transition-colors hover:bg-blush"
            >
              {c.label}
            </Link>
          ))}

          <div className="my-2 border-t border-border" />

          <Link
            to="/wishlist"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors hover:bg-blush"
            style={{ color: navLinkColor }}
          >
            <HiOutlineHeart size={18} /> Wishlist
            {wishlistCount > 0 && (
              <span className="ml-auto rounded-full bg-primaryLight px-2 py-0.5 text-[10px] font-bold text-primary">
                {wishlistCount}
              </span>
            )}
          </Link>

          {token ? (
            <>
              <Link
                to="/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors hover:bg-blush"
                style={{ color: navLinkColor }}
              >
                <HiOutlineUser size={18} /> My profile
              </Link>
              <Link
                to="/orders"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors hover:bg-blush"
                style={{ color: navLinkColor }}
              >
                <HiOutlineClipboardList size={18} /> My orders
              </Link>
              {/* NEW: Notifications row with unread badge */}
              <Link
                to="/profile?tab=notifications"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-colors hover:bg-blush"
                style={{ color: navLinkColor }}
              >
                <HiOutlineBell size={18} /> Notifications
                {unread > 0 && (
                  <span className="ml-auto rounded-full bg-primaryLight px-2 py-0.5 text-[10px] font-bold text-primary">
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </Link>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium text-danger transition-colors hover:bg-red-50"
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