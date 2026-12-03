import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  HiOutlineViewGrid,
  HiOutlineCube,
  HiOutlineTag,
  HiOutlineClipboardList,
  HiOutlineUsers,
  HiOutlineCreditCard,
  HiOutlineTicket,
  HiOutlineChartBar,
  HiOutlineSpeakerphone,
  HiOutlineHeart,
  HiOutlineChatAlt2,
  HiOutlineCog,
  HiOutlineColorSwatch,
  HiOutlineLogout,
  HiOutlineSearch,
  HiOutlineBell,
  HiOutlineArrowsExpand,
  HiOutlineChevronRight,
  HiOutlineExternalLink,
  HiOutlinePencilAlt, // NEW
  HiMenu,
  HiX,
} from "react-icons/hi";
import { useTheme } from "./context/ThemeContext";
import YunaLogo, { YunaFlower } from "../components/YunaLogo";
import { ADMIN_TOKEN_KEY } from "../lib/tokens";
import { getAllOrders, getMessages } from "../api";

const AdminLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [counts, setCounts] = useState({ orders: 0, messages: 0 });
  const searchRef = useRef(null);

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    navigate("/admin/login");
  };

  // Badge numbers: orders waiting for action + unread messages
  const loadCounts = useCallback(async () => {
    try {
      const [o, m] = await Promise.all([getAllOrders(), getMessages()]);
      const orders = o?.success
        ? (o.orders || []).filter(
            (x) => x.status === "Order Placed" || x.status === "Pending Verification"
          ).length
        : 0;
      const messages = m?.success
        ? (m.messages || []).filter((x) => x.status === "unread").length
        : 0;
      setCounts({ orders, messages });
    } catch {
      /* keep the old numbers */
    }
  }, []);

  useEffect(() => {
    loadCounts();
  }, [loadCounts, location.pathname]);

  useEffect(() => {
    const id = setInterval(loadCounts, 60000);
    return () => clearInterval(id);
  }, [loadCounts]);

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

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.();
  };

  const navItems = [
    { to: "/admin", end: true, icon: HiOutlineViewGrid, label: "Dashboard" },
    { to: "/admin/products", icon: HiOutlineCube, label: "Products", chevron: true },
    { to: "/admin/categories", icon: HiOutlineTag, label: "Categories" },
    { to: "/admin/orders", icon: HiOutlineClipboardList, label: "Orders", badge: counts.orders },
    { to: "/admin/customers", icon: HiOutlineUsers, label: "Customers" },
    { to: "/admin/payments", icon: HiOutlineCreditCard, label: "Payments" },
    { to: "/admin/coupons", icon: HiOutlineTicket, label: "Coupons" },
    { to: "/admin/analytics", icon: HiOutlineChartBar, label: "Analytics" },
    { to: "/admin/marketing", icon: HiOutlineSpeakerphone, label: "Marketing" },
    { to: "/admin/blog", icon: HiOutlinePencilAlt, label: "Blog" }, // NEW
    { to: "/admin/reviews", icon: HiOutlineHeart, label: "Reviews" },
    { to: "/admin/messages", icon: HiOutlineChatAlt2, label: "Messages", badge: counts.messages },
    { to: "/admin/settings", icon: HiOutlineCog, label: "Settings" },
    { to: "/admin/customizer", icon: HiOutlineColorSwatch, label: "Customizer" },
  ];

  const brandName = theme.brandName || "Yuna";

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-medium transition-all ${
      isActive
        ? "bg-gradient-to-r from-rose2 to-primaryLight text-plum shadow-card"
        : "text-ink2 hover:bg-white/70"
    }`;

  const renderSidebar = () => (
    <>
      <div className="px-6 pt-7 pb-4">
        {theme.logoUrl ? (
          <span className="flex items-center gap-3">
            <img
              src={theme.logoUrl}
              alt="logo"
              className="h-10 w-10 rounded-full object-cover border border-border"
            />
            <span className="font-display text-2xl font-semibold text-ink">{brandName}</span>
          </span>
        ) : (
          <YunaLogo name={brandName} subtitle="Admin Panel" textClass="text-2xl text-ink" />
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-2">
        {navItems.map(({ to, end, icon: Icon, label, badge, chevron }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={linkClass}
            onClick={() => setSidebarOpen(false)}
          >
            <Icon size={19} />
            <span className="flex-1">{label}</span>
            {chevron && <HiOutlineChevronRight size={15} className="opacity-60" />}
            {badge > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-white">
                {badge > 99 ? "99+" : badge}
              </span>
            )}
          </NavLink>
        ))}

        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium text-ink2 hover:bg-white/70"
        >
          <HiOutlineExternalLink size={19} /> View Store
        </a>
        <button
          onClick={() => {
            setSidebarOpen(false);
            handleLogout();
          }}
          className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-medium text-ink2 hover:bg-white/70"
        >
          <HiOutlineLogout size={19} /> Log Out
        </button>
      </nav>

      <div className="m-4 overflow-hidden rounded-3xl bg-gradient-to-br from-rose2 to-primaryLight p-4 text-center shadow-card">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/80">
          <YunaFlower size={30} />
        </div>
        <p className="font-display text-sm font-semibold text-ink">Grow Your Store with {brandName}</p>
        <Link
          to="/admin/settings"
          onClick={() => setSidebarOpen(false)}
          className="btn-rose mt-3 !px-4 !py-1.5 text-xs"
        >
          Upgrade Plan <HiOutlineChevronRight size={12} />
        </Link>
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
        className="hidden h-screen w-64 shrink-0 flex-col border-r border-border md:sticky md:top-0 md:flex"
        style={{ background: "var(--admin-sidebar-bg)" }}
      >
        {renderSidebar()}
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-64 transform flex-col transition-transform duration-300 ease-in-out md:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        style={{ background: "var(--admin-sidebar-bg)" }}
      >
        <button
          onClick={() => setSidebarOpen(false)}
          className="absolute right-4 top-4 rounded-lg p-1 text-ink2 hover:bg-white/60"
        >
          <HiX size={20} />
        </button>
        {renderSidebar()}
      </aside>

      <main className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        {/* Top bar */}
        <div
          className="sticky top-0 z-30 flex items-center gap-3 border-b border-border/70 px-4 py-3 backdrop-blur-md md:px-8"
          style={{ background: "rgba(255,247,250,0.9)" }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-1.5 text-ink hover:bg-primaryLight md:hidden"
          >
            <HiMenu size={22} />
          </button>

          <div className="hidden max-w-xl flex-1 items-center gap-2 rounded-full border border-border bg-white px-4 py-2.5 shadow-card md:flex">
            <HiOutlineSearch className="text-stone" size={18} />
            <input
              ref={searchRef}
              placeholder="Search anything... ⌘K"
              className="w-full bg-transparent text-sm outline-none placeholder:text-stoneLight"
            />
          </div>

          <span className="font-display text-lg font-semibold md:hidden">{brandName}</span>

          <div className="ml-auto flex items-center gap-3">
            <Link
              to="/admin/messages"
              className="relative rounded-full bg-white p-2.5 text-ink2 shadow-card hover:bg-primaryLight"
              aria-label="Notifications"
            >
              <HiOutlineBell size={19} />
              {counts.messages + counts.orders > 0 && (
                <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                  {counts.messages + counts.orders > 99 ? "99+" : counts.messages + counts.orders}
                </span>
              )}
            </Link>

            <button
              onClick={toggleFullscreen}
              className="hidden rounded-full bg-white p-2.5 text-ink2 shadow-card hover:bg-primaryLight sm:block"
              aria-label="Toggle fullscreen"
            >
              <HiOutlineArrowsExpand size={19} />
            </button>

            <div className="flex items-center gap-2.5 rounded-full bg-white py-1.5 pl-1.5 pr-4 shadow-card">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-accent to-primary text-xs font-bold text-white">
                {brandName.charAt(0).toUpperCase()}
              </span>
              <span className="hidden leading-tight sm:block">
                <span className="block text-xs font-semibold text-ink">{brandName} Admin</span>
                <span className="block text-[10px] text-stone">Administrator</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex-1">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;