import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  HiOutlineViewGrid,
  HiOutlineCube,
  HiOutlineCollection,
  HiOutlineClipboardList,
  HiOutlineUsers,
  HiOutlineCreditCard,
  HiOutlineTag,
  HiOutlineChartBar,
  HiOutlineSpeakerphone,
  HiOutlineStar,
  HiOutlineChatAlt,
  HiOutlineCog,
  HiOutlineColorSwatch,
  HiOutlineLogout,
  HiOutlineSearch,
  HiOutlineBell,
  HiOutlineArrowsExpand,
  HiOutlineChevronDown,
  HiMenu,
  HiX,
} from "react-icons/hi";
import { useTheme } from "./context/ThemeContext";
import { getAllOrders } from "../api";
import { cldImage } from "../lib/cloudinary";

// The Yuna design shows pages that do not exist in the backend yet
// (Categories, Customers, Payments, ...). They are shown greyed out with a
// "Soon" tag so the menu matches the design without leading to broken pages.
// Set to false to hide them completely.
const SHOW_COMING_SOON = true;

const NAV = [
  { to: "/admin", end: true, icon: HiOutlineViewGrid, label: "Dashboard" },
  { to: "/admin/products", icon: HiOutlineCube, label: "Products" },
  { icon: HiOutlineCollection, label: "Categories", soon: true },
  { to: "/admin/orders", icon: HiOutlineClipboardList, label: "Orders", badge: "orders" },
  { icon: HiOutlineUsers, label: "Customers", soon: true },
  { icon: HiOutlineCreditCard, label: "Payments", soon: true },
  { icon: HiOutlineTag, label: "Coupons", soon: true },
  { icon: HiOutlineChartBar, label: "Analytics", soon: true },
  { icon: HiOutlineSpeakerphone, label: "Marketing", soon: true },
  { icon: HiOutlineStar, label: "Reviews", soon: true },
  { icon: HiOutlineChatAlt, label: "Messages", soon: true },
  { to: "/admin/settings", icon: HiOutlineCog, label: "Settings" },
  { to: "/admin/customizer", icon: HiOutlineColorSwatch, label: "Customizer" },
];

const FlowerMark = ({ size = 38 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <g fill="var(--admin-primary)">
      <ellipse cx="20" cy="9" rx="5.2" ry="8" />
      <ellipse cx="20" cy="31" rx="5.2" ry="8" />
      <ellipse cx="9" cy="20" rx="8" ry="5.2" />
      <ellipse cx="31" cy="20" rx="8" ry="5.2" />
      <ellipse cx="12" cy="12" rx="4.6" ry="7" transform="rotate(-45 12 12)" opacity="0.85" />
      <ellipse cx="28" cy="12" rx="4.6" ry="7" transform="rotate(45 28 12)" opacity="0.85" />
      <ellipse cx="12" cy="28" rx="4.6" ry="7" transform="rotate(45 12 28)" opacity="0.85" />
      <ellipse cx="28" cy="28" rx="4.6" ry="7" transform="rotate(-45 28 28)" opacity="0.85" />
    </g>
    <circle cx="20" cy="20" r="4.2" fill="#FBE4EA" />
  </svg>
);

const AdminLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pendingOrders, setPendingOrders] = useState(0);
  const searchRef = useRef(null);

  // Orders waiting for the admin: freshly placed, or CBE transfers to verify.
  useEffect(() => {
    getAllOrders()
      .then((data) => {
        if (data?.success) {
          const waiting = (data.orders || []).filter(
            (o) => o.status === "Order Placed" || o.status === "Pending Verification"
          );
          setPendingOrders(waiting.length);
        }
      })
      .catch(() => {});
  }, [location.pathname]);

  // Ctrl/⌘ + K focuses the search box
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("marqato_token");
    navigate("/admin/login");
  };

  // Quick jump: type a page name ("orders", "settings") and press Enter.
  const handleSearch = (e) => {
    e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) return;
    const hit = NAV.find((n) => n.to && n.label.toLowerCase().includes(q));
    if (hit) {
      navigate(hit.to);
      setSearch("");
      searchRef.current?.blur();
    } else {
      toast.error("No admin page matches that. Try Products, Orders or Settings.");
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.();
    }
  };

  const items = NAV.filter((n) => SHOW_COMING_SOON || !n.soon);
  const brand = theme.brandName || "Yuna";

  const linkClass = ({ isActive }) =>
    `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive ? "" : "hover:bg-white/70"
    }`;

  const activeStyle = {
    background: "color-mix(in srgb, var(--admin-primary) 14%, white)",
    color: "var(--admin-primary)",
  };
  const idleStyle = { color: "var(--admin-sidebar-text)" };

  const renderSidebar = () => (
    <>
      {/* Brand */}
      <div className="flex items-center gap-3 px-6 pb-4 pt-6">
        {theme.logoUrl ? (
          <img
            src={cldImage(theme.logoUrl, { w: 80, h: 80, crop: "fill" })}
            alt="logo"
            className="h-10 w-10 rounded-full border border-border object-cover"
          />
        ) : (
          <FlowerMark />
        )}
        <div>
          <p className="font-display text-2xl font-semibold leading-none" style={{ color: "var(--admin-sidebar-text)" }}>
            {brand}
          </p>
          <p className="mt-1 text-[11px] text-stone">Admin Panel</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-4 py-3">
        {items.map(({ to, end, icon: Icon, label, soon, badge }) =>
          soon ? (
            <div
              key={label}
              className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium opacity-45"
              style={idleStyle}
              title="Coming soon"
            >
              <Icon size={19} />
              <span className="flex-1">{label}</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-stone">
                Soon
              </span>
            </div>
          ) : (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={linkClass}
              style={({ isActive }) => (isActive ? activeStyle : idleStyle)}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={19} />
              <span className="flex-1">{label}</span>
              {badge === "orders" && pendingOrders > 0 && (
                <span
                  className="flex h-5 min-w-[22px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white"
                  style={{ background: "var(--admin-primary)" }}
                >
                  {pendingOrders > 99 ? "99+" : pendingOrders}
                </span>
              )}
            </NavLink>
          )
        )}

        <button
          onClick={() => {
            setSidebarOpen(false);
            handleLogout();
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors hover:bg-white/70"
          style={idleStyle}
        >
          <HiOutlineLogout size={19} /> Log Out
        </button>
      </nav>

      {/* Footer card */}
      <div className="m-4 rounded-2xl border border-border bg-white p-4 text-center shadow-card">
        <p className="font-display text-sm font-semibold text-ink">Grow Your Store with {brand}</p>
        <p className="mt-1 text-xs text-stone">Make the storefront truly yours.</p>
        <NavLink to="/admin/customizer" className="btn-rose mt-3 w-full !py-2 text-xs">
          Open Customizer
        </NavLink>
      </div>
    </>
  );

  return (
    <div
      className="flex min-h-screen font-body text-ink"
      style={{
        background: "var(--admin-dash-bg)",
        backgroundImage: "var(--admin-bg-image)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        fontFamily: "var(--admin-font)",
        fontSize: "var(--admin-font-size)",
      }}
    >
      {/* Desktop sidebar */}
      <aside
        className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border md:flex"
        style={{ background: "var(--admin-sidebar-bg)" }}
      >
        {renderSidebar()}
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-ink/40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Mobile drawer */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-64 transform flex-col border-r border-border transition-transform duration-300 ease-in-out md:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ background: "var(--admin-sidebar-bg)" }}
      >
        <button
          onClick={() => setSidebarOpen(false)}
          className="absolute right-3 top-4 rounded-lg p-1 text-stone hover:bg-white/70"
          aria-label="Close menu"
        >
          <HiX size={20} />
        </button>
        {renderSidebar()}
      </aside>

      {/* Main */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-white/80 px-4 py-3 backdrop-blur-md md:px-8">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-1.5 text-ink2 hover:bg-blush md:hidden"
            aria-label="Open menu"
          >
            <HiMenu size={22} />
          </button>

          <form
            onSubmit={handleSearch}
            className="flex max-w-xl flex-1 items-center rounded-full border border-border bg-white px-4 py-2 shadow-card focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15"
          >
            <HiOutlineSearch className="mr-2 shrink-0 text-stone" size={18} />
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Jump to a page…"
              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-stoneLight"
            />
            <kbd className="ml-2 hidden rounded-md bg-blush px-1.5 py-0.5 text-[10px] font-semibold text-stone sm:block">
              Ctrl K
            </kbd>
          </form>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => navigate("/admin/orders")}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-border bg-white text-ink2 shadow-card transition-colors hover:text-primary"
              aria-label="Orders waiting"
              title="Orders waiting"
            >
              <HiOutlineBell size={20} />
              {pendingOrders > 0 && (
                <span
                  className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white"
                  style={{ background: "var(--admin-primary)" }}
                >
                  {pendingOrders > 99 ? "99+" : pendingOrders}
                </span>
              )}
            </button>

            <button
              onClick={toggleFullscreen}
              className="hidden h-10 w-10 items-center justify-center rounded-full border border-border bg-white text-ink2 shadow-card transition-colors hover:text-primary sm:flex"
              aria-label="Toggle full screen"
              title="Full screen"
            >
              <HiOutlineArrowsExpand size={19} />
            </button>

            {/* Profile */}
            <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2.5 rounded-full border border-border bg-white py-1.5 pl-1.5 pr-3 shadow-card"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
              >
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white"
                  style={{ background: "var(--admin-primary)" }}
                >
                  A
                </span>
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block text-xs font-semibold text-ink">Admin</span>
                  <span className="block text-[11px] text-stone">Administrator</span>
                </span>
                <HiOutlineChevronDown size={14} className="text-stone" />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-48 overflow-hidden rounded-2xl border border-border bg-white p-1.5 shadow-dropdown"
                >
                  <NavLink
                    to="/"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm text-ink2 hover:bg-blush"
                    role="menuitem"
                  >
                    View store
                  </NavLink>
                  <NavLink
                    to="/admin/settings"
                    onClick={() => setProfileOpen(false)}
                    className="block rounded-xl px-3 py-2 text-sm text-ink2 hover:bg-blush"
                    role="menuitem"
                  >
                    Settings
                  </NavLink>
                  <button
                    onClick={handleLogout}
                    className="block w-full rounded-xl px-3 py-2 text-left text-sm text-danger hover:bg-red-50"
                    role="menuitem"
                  >
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="flex-1">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;