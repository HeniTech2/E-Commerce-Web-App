import { useContext } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  HiOutlineHome,
  HiOutlineViewGrid,
  HiOutlineHeart,
  HiOutlineShoppingBag,
  HiOutlineUser,
} from "react-icons/hi";
import { ShopContext } from "../context/ShopContext";

// Bottom tab bar for phones (the mobile screens in the Yuna mockups).
// Hidden on pages that have their own bottom bar or a focused flow.
const HIDDEN_ON = ["/product/", "/checkout", "/login"];

const MobileTabBar = () => {
  const { cartCount, wishlist, token } = useContext(ShopContext);
  const { pathname } = useLocation();

  if (HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;

  const tabs = [
    { to: "/", label: "Home", icon: HiOutlineHome, end: true },
    { to: "/shop", label: "Shop", icon: HiOutlineViewGrid },
    { to: "/wishlist", label: "Wishlist", icon: HiOutlineHeart, count: wishlist?.length || 0 },
    { to: "/cart", label: "Cart", icon: HiOutlineShoppingBag, count: cartCount || 0 },
    { to: token ? "/profile" : "/login", label: token ? "Account" : "Sign in", icon: HiOutlineUser },
  ];

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-white/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around">
        {tabs.map(({ to, label, icon: Icon, end, count }) => (
          <li key={label} className="flex-1">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
                  isActive ? "text-primary" : "text-stone"
                }`
              }
            >
              <span className="relative">
                <Icon size={22} />
                {count > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default MobileTabBar;