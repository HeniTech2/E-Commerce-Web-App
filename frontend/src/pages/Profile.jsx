import { useState, useContext, useEffect, useMemo } from "react";
import { Link, useNavigate, useSearchParams, useLocation } from "react-router-dom"; // NEW: useSearchParams, useLocation
import { toast } from "sonner";
import {
  HiOutlineViewGrid,
  HiOutlineClipboardList,
  HiOutlineHeart,
  HiOutlineCog,
  HiOutlineLogout,
  HiOutlineLockClosed,
  HiOutlineUser,
  HiOutlineLocationMarker,
  HiOutlineCreditCard,
  HiOutlineStar,
  HiOutlineSupport,
  HiOutlineBell,
  HiArrowRight,
} from "react-icons/hi";
import { ShopContext, currency } from "../context/ShopContext";
import { api, updateProfile, changePassword, getUnreadCount } from "../api";
import { LIMITS, PASSWORD_HINT, cleanLine, emailError, nameError, normalizeEmail, passwordError } from "../lib/validate";
import { cldImage } from "../lib/cloudinary";
import AddressesTab from "../components/profile/AddressesTab";
import PaymentMethodsTab from "../components/profile/PaymentMethodsTab";
import ReviewsTab from "../components/profile/ReviewsTab";
import NotificationsTab from "../components/profile/NotificationsTab";

const statusChip = (status) => {
  switch (status) {
    case "Delivered":
      return "bg-success/10 text-success";
    case "Shipped":
    case "Out for delivery":
      return "bg-primaryLight text-primary";
    case "Payment Rejected":
      return "bg-danger/10 text-danger";
    default:
      return "bg-warning/10 text-warning";
  }
};

// Set this to a real coupon code from Admin > Coupons to show the promo banner. Empty = banner hidden.
const PROMO_CODE = "";
const PROMO_TEXT = "Get 15% OFF your next order";

// NEW: tab names that can be opened with /profile?tab=...
const VALID_TABS = ["dashboard", "addresses", "payments", "reviews", "notifications", "settings"];

const shortId = (id = "") => `#${String(id).slice(0, 8).toUpperCase()}`;

const StatCard = ({ value, label }) => (
  <div className="rounded-2xl border border-border bg-white p-5 shadow-card">
    <p className="font-display text-3xl font-semibold text-ink">{value}</p>
    <p className="mt-1 text-xs text-stone">{label}</p>
  </div>
);

const Profile = () => {
  const { token, userId, logout, orders, reloadOrders, wishlist } = useContext(ShopContext);
  const navigate = useNavigate();
  const location = useLocation(); // NEW
  const [searchParams] = useSearchParams(); // NEW
  const urlTab = searchParams.get("tab"); // NEW

  // NEW: start on the tab named in the URL (?tab=notifications), otherwise the dashboard
  const [tab, setTab] = useState(VALID_TABS.includes(urlTab) ? urlTab : "dashboard");
  const [user, setUser] = useState(null);
  const [unread, setUnread] = useState(0); // unread notifications (sidebar badge)
  const [profileForm, setProfileForm] = useState({ name: "", email: "" });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // NEW: if the user clicks the navbar bell while already on this page, switch tab again
  useEffect(() => {
    if (VALID_TABS.includes(urlTab)) setTab(urlTab);
  }, [urlTab, location.key]);

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }
    api("/api/user/profile/get", { method: "POST", body: JSON.stringify({ userId }) }).then((data) => {
      if (data.success) {
        setUser(data.user);
        setProfileForm({ name: data.user.name, email: data.user.email });
      }
    });
  }, [token, userId, navigate]);

  useEffect(() => {
    if (token) reloadOrders();
  }, [token, reloadOrders]);

  // Load the unread count once so the badge shows before the tab is opened
  useEffect(() => {
    if (!token) return;
    getUnreadCount()
      .then((d) => {
        if (d.success) setUnread(d.unread || 0);
      })
      .catch(() => {});
  }, [token]);

  const stats = useMemo(() => {
    const valid = (orders || []).filter((o) => o.status !== "Payment Rejected");
    return {
      count: (orders || []).length,
      spent: valid.reduce((s, o) => s + (o.amount || 0), 0),
      wishlist: wishlist?.length || 0,
    };
  }, [orders, wishlist]);

  const recent = useMemo(
    () => [...(orders || [])].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3),
    [orders]
  );

  const handleProfile = async (e) => {
    e.preventDefault();

    const name = cleanLine(profileForm.name);
    const email = normalizeEmail(profileForm.email);
    const problem = nameError(name) || emailError(email);
    if (problem) {
      toast.error(problem);
      return;
    }

    setSavingProfile(true);
    try {
      const data = await updateProfile(name, email);
      if (data.success) {
        setUser(data.user);
        toast.success("Profile updated");
      } else {
        toast.error(data.message || "Failed to update profile");
      }
    } catch {
      toast.error("Could not connect to server");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (e) => {
    e.preventDefault();
    const problem = passwordError(passwordForm.newPassword);
    if (problem) {
      toast.error(problem);
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirm) {
      toast.error("New passwords do not match");
      return;
    }
    setSavingPassword(true);
    try {
      const data = await changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      if (data.success) {
        toast.success("Password changed successfully");
        setPasswordForm({ currentPassword: "", newPassword: "", confirm: "" });
      } else {
        toast.error(data.message || "Failed to change password");
      }
    } catch {
      toast.error("Could not connect to server");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  if (!user) {
    return <div className="mx-auto max-w-7xl px-5 py-24 text-center text-stone">Loading…</div>;
  }

  const firstName = (user.name || "").split(" ")[0] || "there";
  const memberSince = new Date(user.createdAt).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
  });

  const navBtn = (active) =>
    `flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
      active ? "bg-primaryLight text-primary" : "text-ink2 hover:bg-blush"
    }`;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
      <div className="grid gap-6 lg:grid-cols-4 lg:gap-8">
        {/* ── Sidebar ── */}
        <aside className="h-fit rounded-3xl border border-border bg-white p-5 shadow-card lg:sticky lg:top-24">
          <div className="flex flex-col items-center border-b border-border pb-5 text-center">
            <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-blush-gradient font-display text-3xl font-semibold text-primary ring-4 ring-white shadow-soft">
              {(user.name || "?").charAt(0).toUpperCase()}
            </div>
            <p className="font-display text-lg font-semibold text-ink">{user.name}</p>
            <p className="max-w-full truncate text-xs text-stone">{user.email}</p>
          </div>

          <nav className="mt-4 space-y-1">
            <button className={navBtn(tab === "dashboard")} onClick={() => setTab("dashboard")}>
              <HiOutlineViewGrid size={18} /> Dashboard
            </button>
            <Link to="/orders" className={navBtn(false)}>
              <HiOutlineClipboardList size={18} /> My Orders
            </Link>
            <Link to="/wishlist" className={navBtn(false)}>
              <HiOutlineHeart size={18} /> Wishlist
            </Link>
            <button className={navBtn(tab === "addresses")} onClick={() => setTab("addresses")}>
              <HiOutlineLocationMarker size={18} /> Addresses
            </button>
            <button className={navBtn(tab === "payments")} onClick={() => setTab("payments")}>
              <HiOutlineCreditCard size={18} /> Payment Methods
            </button>
            <button className={navBtn(tab === "reviews")} onClick={() => setTab("reviews")}>
              <HiOutlineStar size={18} /> Reviews
            </button>
            <button className={navBtn(tab === "notifications")} onClick={() => setTab("notifications")}>
              <HiOutlineBell size={18} /> Notifications
              {unread > 0 && (
                <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-white">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </button>
            <button className={navBtn(tab === "settings")} onClick={() => setTab("settings")}>
              <HiOutlineCog size={18} /> Account Settings
            </button>
            <Link to="/contact" className={navBtn(false)}>
              <HiOutlineSupport size={18} /> Help &amp; Support
            </Link>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-danger transition-colors hover:bg-red-50"
            >
              <HiOutlineLogout size={18} /> Log Out
            </button>
          </nav>
        </aside>

        {/* ── Content ── */}
        <section className="lg:col-span-3">
          {tab === "dashboard" && (
            <div>
              <h1 className="font-display text-3xl font-medium text-ink md:text-4xl">
                Welcome back, {firstName}! <span className="text-2xl">👋</span>
              </h1>
              <p className="mb-8 mt-1 text-sm text-stone">
                Here's what's happening with your account. Member since {memberSince}.
              </p>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <StatCard value={stats.count} label="Total Orders" />
                <StatCard value={`${currency} ${stats.spent.toLocaleString()}`} label="Total Spent" />
                <StatCard value={stats.wishlist} label="Wishlist Items" />
              </div>

              <div className="mt-8 rounded-3xl border border-border bg-white p-5 shadow-card md:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-xl font-semibold text-ink">Recent Orders</h2>
                  <Link
                    to="/orders"
                    className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    View All <HiArrowRight size={12} />
                  </Link>
                </div>

                {recent.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="mb-4 text-sm text-stone">You haven't placed any orders yet.</p>
                    <Link to="/shop" className="btn-rose !py-2.5 text-sm">
                      Start Shopping <HiArrowRight />
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {recent.map((o) => {
                      const first = Array.isArray(o.items) ? o.items[0] : null;
                      const more = Array.isArray(o.items) ? o.items.length - 1 : 0;
                      return (
                        <div key={o.id} className="flex flex-wrap items-center gap-4 py-4">
                          {first?.image ? (
                            <img
                              src={cldImage(first.image, { w: 120, h: 150, crop: "fill" })}
                              alt={first.name}
                              loading="lazy"
                              className="h-16 w-14 shrink-0 rounded-xl bg-blush object-cover"
                            />
                          ) : (
                            <div className="h-16 w-14 shrink-0 rounded-xl bg-blush" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-1 font-display text-sm font-semibold text-ink">
                              {first?.name || "Order"}
                              {more > 0 && <span className="font-body text-stone"> +{more} more</span>}
                            </p>
                            <p className="text-xs text-stone">
                              {shortId(o.id)} · {new Date(o.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                            </p>
                            <span className={`mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusChip(o.status)}`}>
                              {o.status}
                            </span>
                          </div>
                          <span className="text-sm font-bold text-primary">
                            {currency} {o.amount?.toLocaleString()}
                          </span>
                          <Link to="/track" className="btn-outline-rose !px-4 !py-2 text-xs">
                            Track Order
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {PROMO_CODE && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-blush-gradient p-6 shadow-card">
                  <div>
                    <p className="font-display text-xl font-semibold text-ink">{PROMO_TEXT}</p>
                    <p className="mt-1 text-xs text-stone">
                      Use code <span className="font-bold text-primary">{PROMO_CODE}</span> at checkout.
                    </p>
                  </div>
                  <Link to="/shop" className="btn-rose !py-2.5 text-sm">
                    Shop Now <HiArrowRight />
                  </Link>
                </div>
              )}
            </div>
          )}

          {tab === "addresses" && <AddressesTab defaultName={user.name} />}
          {tab === "payments" && <PaymentMethodsTab />}
          {tab === "reviews" && <ReviewsTab />}
          {tab === "notifications" && <NotificationsTab onUnreadChange={setUnread} />}

          {tab === "settings" && (
            <div>
              <h1 className="font-display text-3xl font-medium text-ink md:text-4xl">Settings</h1>
              <p className="mb-8 mt-1 text-sm text-stone">Update your details and password.</p>

              {/* Profile info */}
              <div className="mb-6 rounded-3xl border border-border bg-white p-6 shadow-card">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primaryLight">
                    <HiOutlineUser className="text-primary" size={18} />
                  </div>
                  <p className="font-display text-lg font-semibold text-ink">Personal details</p>
                </div>
                <form onSubmit={handleProfile} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-stone" htmlFor="pf-name">
                        Full name
                      </label>
                      <input
                        id="pf-name"
                        required
                        maxLength={LIMITS.name.max}
                        value={profileForm.name}
                        onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                        placeholder="Full name"
                        className="yuna-input"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-stone" htmlFor="pf-email">
                        Email
                      </label>
                      <input
                        id="pf-email"
                        required
                        type="email"
                        maxLength={LIMITS.email.max}
                        value={profileForm.email}
                        onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                        placeholder="Email"
                        className="yuna-input"
                      />
                    </div>
                  </div>
                  <button type="submit" disabled={savingProfile} className="btn-rose !py-2.5 text-sm">
                    {savingProfile ? "Saving…" : "Save changes"}
                  </button>
                </form>
              </div>

              {/* Change password */}
              <div className="rounded-3xl border border-border bg-white p-6 shadow-card">
                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primaryLight">
                    <HiOutlineLockClosed className="text-primary" size={18} />
                  </div>
                  <div>
                    <p className="font-display text-lg font-semibold text-ink">Change password</p>
                    <p className="text-xs text-stone">Minimum 8 characters</p>
                  </div>
                </div>
                <form onSubmit={handlePassword} className="space-y-4">
                  <input
                    required
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    placeholder="Current password"
                    className="yuna-input"
                  />
                  <input
                    required
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    maxLength={128}
                    placeholder="New password"
                    className="yuna-input"
                  />
                  <p className="-mt-2 text-xs text-stone">{PASSWORD_HINT}</p>
                  <input
                    required
                    type="password"
                    value={passwordForm.confirm}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirm: e.target.value })}
                    placeholder="Confirm new password"
                    className="yuna-input"
                  />
                  <button type="submit" disabled={savingPassword} className="btn-rose !py-2.5 text-sm">
                    {savingPassword ? "Updating…" : "Update password"}
                  </button>
                </form>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Profile;