import { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner"; // NEW
import {
  HiCheck,
  HiOutlineShoppingBag,
  HiOutlineLocationMarker,
  HiOutlinePhone,
  HiOutlineExclamationCircle,
  HiArrowRight,
  HiChevronRight,
  HiOutlineRefresh, // NEW
} from "react-icons/hi";
import { ShopContext, currency } from "../context/ShopContext";
import { cldImage } from "../lib/cloudinary";
import { makeVariant, variantText } from "../lib/productMeta";

// The order statuses your admin panel can set (admin/pages/Orders.jsx).
const TRACK_STEPS = ["Order Placed", "Packing", "Shipped", "Out for delivery", "Delivered"];

const statusChip = (status) => {
  switch (status) {
    case "Delivered":
      return "bg-success/10 text-success";
    case "Shipped":
    case "Out for delivery":
      return "bg-primaryLight text-primary";
    case "Packing":
    case "Order Placed":
      return "bg-warning/10 text-warning";
    case "Pending Verification":
      return "bg-warning/10 text-warning";
    case "Payment Rejected":
      return "bg-danger/10 text-danger";
    default:
      return "bg-blush text-stone";
  }
};

const shortId = (id = "") => `#${String(id).slice(0, 8).toUpperCase()}`;

const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

// ── Step tracker ────────────────────────────────────────────────────────────
const Tracker = ({ status, date }) => {
  const current = TRACK_STEPS.indexOf(status);

  return (
    <ol className="grid grid-cols-5 gap-1">
      {TRACK_STEPS.map((label, i) => {
        const done = i <= current;
        const isCurrent = i === current;
        return (
          <li key={label} className="relative flex flex-col items-center text-center">
            {/* connector line to the next step */}
            {i < TRACK_STEPS.length - 1 && (
              <span
                className={`absolute left-1/2 top-[15px] h-0.5 w-full ${
                  i < current ? "bg-primary" : "bg-border"
                }`}
                aria-hidden="true"
              />
            )}
            <span
              className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors ${
                done
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-white text-stoneLight"
              } ${isCurrent ? "ring-4 ring-primary/15" : ""}`}
            >
              {done ? <HiCheck size={15} /> : i + 1}
            </span>
            <span
              className={`mt-2 text-[11px] leading-tight sm:text-xs ${
                done ? "font-semibold text-ink" : "text-stone"
              }`}
            >
              {label}
            </span>
            {i === 0 && <span className="mt-0.5 text-[10px] text-stone">{formatDate(date)}</span>}
          </li>
        );
      })}
    </ol>
  );
};

// ── One order ───────────────────────────────────────────────────────────────
const OrderCard = ({ o }) => {
  const { products, cart, updateQty } = useContext(ShopContext); // NEW
  const navigate = useNavigate(); // NEW
  const [reordering, setReordering] = useState(false); // NEW
  const items = Array.isArray(o.items) ? o.items : [];

  // NEW: put the items of this order back into the cart, then open the cart.
  // Items that no longer exist in the shop, or are sold out, are skipped.
  const handleReorder = async () => {
    setReordering(true);
    let added = 0;
    let skipped = 0;
    try {
      for (const it of items) {
        const id = it.id || it.productId;
        const product = (products || []).find((p) => p.id === id);
        if (!product || product.stock <= 0) {
          skipped += 1;
          continue;
        }
        const size = makeVariant(it.size, it.color);
        const qty = Number(it.quantity || it.qty || 1);
        const current = cart?.[id]?.[size] || 0;
        await updateQty(id, size, Math.min(current + qty, product.stock));
        added += 1;
      }
    } catch (e) {
      console.error("Reorder failed", e);
      toast.error("Could not add the items. Please try again.");
      setReordering(false);
      return;
    }
    setReordering(false);
    if (added === 0) {
      toast.error("These items are no longer available.");
      return;
    }
    if (skipped > 0) toast.info(`${skipped} item${skipped > 1 ? "s were" : " was"} not available and skipped.`);
    else toast.success("Items added to your cart.");
    navigate("/cart");
  };
  const addr = o.address || {};
  const needsAttention = o.status === "Pending Verification" || o.status === "Payment Rejected";

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-white shadow-card">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-blush-gradient px-5 py-4 md:px-6">
        <div>
          <p className="font-display text-lg font-semibold text-ink" title={o.id}>
            Order {shortId(o.id)}
          </p>
          <p className="text-xs text-stone">
            Placed {formatDate(o.date)} · via {o.paymentMethod}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusChip(o.status)}`}>
          {o.status}
        </span>
      </div>

      <div className="grid gap-6 p-5 md:p-6 lg:grid-cols-5">
        {/* Left: tracker + items */}
        <div className="lg:col-span-3">
          {needsAttention ? (
            <div
              className={`flex items-start gap-3 rounded-2xl px-4 py-3 text-sm ${
                o.status === "Payment Rejected"
                  ? "bg-red-50 text-danger"
                  : "bg-blush text-ink2"
              }`}
            >
              <HiOutlineExclamationCircle size={20} className="mt-0.5 shrink-0" />
              <p>
                {o.status === "Payment Rejected"
                  ? "We could not confirm your bank transfer. Please contact support with your order ID."
                  : "We're verifying your bank transfer. This usually takes a few hours."}
              </p>
            </div>
          ) : (
            <Tracker status={o.status} date={o.date} />
          )}

          <div className="mt-6 divide-y divide-border rounded-2xl border border-border">
            {items.map((it, idx) => {
              const qty = it.quantity || it.qty || 1;
              return (
                <div key={idx} className="flex items-center gap-3 p-3">
                  {it.image ? (
                    <img
                      src={cldImage(it.image, { w: 120, h: 150, crop: "fill" })}
                      alt={it.name}
                      loading="lazy"
                      className="h-16 w-14 shrink-0 rounded-xl bg-blush object-cover"
                    />
                  ) : (
                    <div className="h-16 w-14 shrink-0 rounded-xl bg-blush" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 font-display text-sm font-semibold text-ink">
                      {it.name}
                    </p>
                    <p className="text-xs text-stone">
                      Qty {qty}
                      {variantText(makeVariant(it.size, it.color), "Size ")}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-primary">
                    {currency} {(it.price * qty).toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: delivery info */}
        <div className="lg:col-span-2">
          <div className="h-full rounded-2xl border border-border bg-blush/60 p-5">
            <h3 className="mb-3 font-display text-base font-semibold text-ink">Delivery Info</h3>
            <p className="text-sm font-medium text-ink">{addr.name || "—"}</p>
            <p className="mt-1 flex items-start gap-2 text-sm text-stone">
              <HiOutlineLocationMarker className="mt-0.5 shrink-0 text-primary" size={16} />
              <span>{[addr.street, addr.city].filter(Boolean).join(", ") || "—"}</span>
            </p>
            {addr.phone && (
              <p className="mt-1.5 flex items-center gap-2 text-sm text-stone">
                <HiOutlinePhone className="shrink-0 text-primary" size={16} />
                {addr.phone}
              </p>
            )}

            <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-stone">Payment</span>
                <span className="font-medium text-ink">{o.payment ? "Paid" : "Not yet paid"}</span>
              </div>
              <div className="flex justify-between text-base font-bold">
                <span className="text-ink">Total</span>
                <span className="text-primary">
                  {currency} {o.amount?.toLocaleString()}
                </span>
              </div>
            </div>

            {/* NEW: reorder */}
            <button
              type="button"
              onClick={handleReorder}
              disabled={reordering || items.length === 0}
              className="btn-rose mt-5 w-full !py-2.5 text-sm"
            >
              <HiOutlineRefresh size={16} /> {reordering ? "Adding…" : "Reorder"}
            </button>
            <Link to="/contact" className="btn-outline-rose mt-3 w-full !py-2.5 text-sm">
              Contact Support
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Page ────────────────────────────────────────────────────────────────────
const Orders = () => {
  const { orders, reloadOrders, token } = useContext(ShopContext);

  useEffect(() => {
    reloadOrders();
  }, [reloadOrders]);

  if (!token) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-24 text-center">
        <h1 className="mb-3 font-display text-3xl font-semibold text-ink">Sign in to track orders</h1>
        <p className="mb-6 text-stone">Your orders and their delivery progress live here.</p>
        <Link to="/login" className="btn-rose">
          Sign in <HiArrowRight />
        </Link>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-5 py-24 text-center">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-primaryLight">
          <HiOutlineShoppingBag className="text-primary" size={34} />
        </div>
        <h1 className="mb-2 font-display text-3xl font-semibold text-ink">No orders yet</h1>
        <p className="mb-6 text-stone">Once you place an order, you can track it here.</p>
        <Link to="/shop" className="btn-rose">
          Start Shopping <HiArrowRight />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 md:px-8 md:py-10">
      <nav className="mb-4 flex items-center gap-1.5 text-xs text-stone" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-primary">Home</Link>
        <HiChevronRight size={12} />
        <span className="text-ink2">My Orders</span>
      </nav>

      <h1 className="mb-1 font-display text-3xl font-medium text-ink md:text-4xl">Track Your Order</h1>
      <p className="mb-8 text-sm text-stone">
        {orders.length} order{orders.length !== 1 ? "s" : ""} · newest first
      </p>

      <div className="space-y-6">
        {[...orders]
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .map((o) => (
            <OrderCard key={o.id} o={o} />
          ))}
      </div>
    </div>
  );
};

export default Orders;