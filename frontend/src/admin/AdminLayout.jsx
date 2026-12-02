import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  HiOutlineViewGrid,
  HiOutlineCube,
  HiOutlineClipboardList,
  HiOutlineLogout,
  HiOutlineCog,
  HiOutlineColorSwatch,
  HiOutlineSearch,
  HiOutlineBell,
  HiOutlineExternalLink,
  HiMenu,
  HiX,
} from "react-icons/hi";
import { useTheme } from "./context/ThemeContext";
import YunaLogo, { YunaFlower } from "../components/YunaLogo";
import { ADMIN_TOKEN_KEY } from "../lib/tokens";

const AdminLayout = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    navigate("/admin/login");
  };

  const navItems = [
    { to: "/admin", end: true, icon: HiOutlineViewGrid, label: "Dashboard" },
    { to: "/admin/products", icon: HiOutlineCube, label: "Products" },
    { to: "/admin/orders", icon: HiOutlineClipboardList, label: "Orders" },
    { to: "/admin/settings", icon: HiOutlineCog, label: "Settings" },
    { to: "/admin/customizer", icon: HiOutlineColorSwatch, label: "Customizer" },
  ];

  const brandName = theme.brandName || "Yuna";

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all ${
      isActive ? "bg-gradient-to-r from-rose2 to-primaryLight text-plum shadow-card" : "text-ink2 hover:bg-white/70"
    }`;

  const SidebarContent = () => (
    <>
      <div className="px-6 pt-7 pb-5">
        {theme.logoUrl ? (
          <span className="flex items-center gap-3">
            <img src={theme.logoUrl} alt="logo" className="h-10 w-10 rounded-full object-cover border border-border" />
            <span className="font-display text-2xl font-semibold text-ink">{brandName}</span>
          </span>
        ) : (
          <YunaLogo name={brandName} subtitle="Admin Panel" textClass="text-2xl text-ink" />
        )}
      </div>

      <nav className="flex-1 space-y-1.5 px-4 py-3">
        {navItems.map(({ to, end, icon: Icon, label }) => (
          <NavLink key={to} to={to} end={end} className={linkClass} onClick={() => setSidebarOpen(false)}>
            <Icon size={19} />
            {label}
          </NavLink>
        ))}
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-ink2 hover:bg-white/70">
          <HiOutlineExternalLink size={19} /> View Store
        </a>
        <button onClick={() => { setSidebarOpen(false); handleLogout(); }} className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-ink2 hover:bg-white/70">
          <HiOutlineLogout size={19} /> Log Out
        </button>
      </nav>

      <div className="m-4 overflow-hidden rounded-3xl bg-gradient-to-br from-rose2 to-primaryLight p-4 text-center shadow-card">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/80"><YunaFlower size={30} /></div>
        <p className="font-display text-sm font-semibold text-ink">Grow Your Store with {brandName}</p>
        <p className="mt-1 text-[11px] text-ink2">Manage. Grow. Succeed.</p>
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
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border md:flex" style={{ background: "var(--admin-sidebar-bg)" }}>
        <SidebarContent />
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-40 bg-ink/40 md:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-full w-64 transform flex-col transition-transform duration-300 ease-in-out md:hidden ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
        style={{ background: "var(--admin-sidebar-bg)" }}
      >
        <button onClick={() => setSidebarOpen(false)} className="absolute right-4 top-4 rounded-lg p-1 text-ink2 hover:bg-white/60"><HiX size={20} /></button>
        <SidebarContent />
      </aside>

      <main className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        {/* Top bar */}
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-border/70 px-4 py-3 backdrop-blur-md md:px-8" style={{ background: "rgba(255,247,250,0.9)" }}>
          <button onClick={() => setSidebarOpen(true)} className="rounded-lg p-1.5 text-ink hover:bg-primaryLight md:hidden"><HiMenu size={22} /></button>
          <div className="hidden max-w-md flex-1 items-center gap-2 rounded-full border border-border bg-white px-4 py-2.5 shadow-card md:flex">
            <HiOutlineSearch className="text-stone" size={18} />
            <input placeholder="Search anything..." className="w-full bg-transparent text-sm outline-none placeholder:text-stoneLight" />
          </div>
          <span className="font-display text-lg font-semibold md:hidden">{brandName}</span>
          <div className="ml-auto flex items-center gap-3">
            <button className="relative rounded-full bg-white p-2.5 text-ink2 shadow-card hover:bg-primaryLight" aria-label="Notifications"><HiOutlineBell size={19} /></button>
            <div className="flex items-center gap-2.5 rounded-full bg-white py-1.5 pl-1.5 pr-4 shadow-card">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-accent to-primary text-xs font-bold text-white">A</span>
              <span className="hidden leading-tight sm:block">
                <span className="block text-xs font-semibold text-ink">Admin</span>
                <span className="block text-[10px] text-stone">Administrator</span>
              </span>
            </div>
          </div>
        </div>

        <div className="flex-1"><Outlet /></div>
      </main>
    </div>
  );
};

export default AdminLayout;