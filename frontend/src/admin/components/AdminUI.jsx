// Small building blocks shared by every Yuna admin page, so each page stays short
// and all of them look the same (cards, headers, pills, modal, stat tiles).
import { useEffect } from "react";
import { HiX } from "react-icons/hi";
import { currency } from "../../context/ShopContext";

export const money = (n) => `${currency} ${Math.round(Number(n) || 0).toLocaleString()}`;

export const fmtDate = (d) => {
  if (!d) return "—";
  const date = new Date(typeof d === "string" && /^\d+$/.test(d) ? Number(d) : d);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

export const shortId = (id = "") => `#${String(id).slice(0, 8).toUpperCase()}`;

export const PageHeader = ({ title, subtitle, children }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="font-display text-3xl font-semibold text-ink">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-stone">{subtitle}</p>}
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </div>
);

export const Card = ({ title, action, children, className = "" }) => (
  <section className={`adm-card p-5 ${className}`}>
    {(title || action) && (
      <div className="mb-4 flex items-center justify-between">
        {title && <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>}
        {action}
      </div>
    )}
    {children}
  </section>
);

export const StatTile = ({ icon: Icon, label, value, hint }) => (
  <div className="adm-card flex items-center gap-4 p-4">
    <span
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
      style={{ background: "color-mix(in srgb, var(--admin-primary) 14%, white)", color: "var(--admin-primary)" }}
    >
      <Icon size={22} />
    </span>
    <div className="min-w-0">
      <p className="truncate text-xs text-stone">{label}</p>
      <p className="font-display text-2xl font-semibold leading-tight text-ink">{value}</p>
      {hint && <p className="text-[11px] text-stone">{hint}</p>}
    </div>
  </div>
);

const TONES = {
  green: "bg-success/10 text-success",
  pink: "bg-primaryLight text-primary",
  amber: "bg-warning/10 text-warning",
  red: "bg-danger/10 text-danger",
  grey: "bg-surface text-stone",
};

export const Pill = ({ tone = "grey", children }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone] || TONES.grey}`}>
    {children}
  </span>
);

export const orderTone = (status) =>
  ({
    Delivered: "green",
    Shipped: "pink",
    "Out for delivery": "pink",
    Packing: "amber",
    "Pending Verification": "amber",
    "Payment Rejected": "red",
  })[status] || "grey";

export const Empty = ({ children }) => (
  <div className="rounded-2xl border border-dashed border-border bg-white/60 p-10 text-center text-sm text-stone">{children}</div>
);

export const Loading = ({ label = "Loading…" }) => <div className="p-8 text-sm text-stone">{label}</div>;

export const Modal = ({ open, onClose, title, children, footer, wide = false }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative max-h-[90vh] w-full overflow-y-auto rounded-3xl border border-border bg-white shadow-dropdown ${wide ? "max-w-2xl" : "max-w-lg"}`}
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-stone hover:bg-blush" aria-label="Close">
            <HiX size={20} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-border px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
};

export const Field = ({ label, children, hint }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-semibold text-ink2">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-[11px] text-stone">{hint}</span>}
  </label>
);

export const Toggle = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className="relative h-6 w-11 shrink-0 rounded-full transition-colors"
    style={{ background: checked ? "var(--admin-primary)" : "#E8D5DD" }}
  >
    <span
      className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform"
      style={{ transform: checked ? "translateX(22px)" : "translateX(2px)" }}
    />
  </button>
);

export const SearchBox = ({ value, onChange, placeholder = "Search…" }) => (
  <input
    value={value}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    className="yuna-input !w-64 !rounded-full !py-2 text-sm"
  />
);