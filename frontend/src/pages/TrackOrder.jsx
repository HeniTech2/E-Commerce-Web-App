import { useContext, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { HiCheck, HiOutlineSearch, HiArrowRight, HiOutlineLocationMarker, HiOutlineExternalLink } from "react-icons/hi"; // NEW: location icons
import { ShopContext, currency } from "../context/ShopContext";
import { getOrderById } from "../api";
import { makeVariant, variantText } from "../lib/productMeta";
import PinMap from "../components/PinMap"; // NEW

// The admin sets these statuses on the Orders page.
const STEPS = [
  { key: "Order Placed", label: "Placed" },
  { key: "Packing", label: "Packing" },
  { key: "Shipped", label: "Shipped" },
  { key: "Out for delivery", label: "Out for Delivery" },
  { key: "Delivered", label: "Delivered" },
];

const fmt = (ms) =>
  new Date(Number(ms)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// NEW: delivery map. It needs no API key: the address is shown on an embedded map.
// Street names are not always on the map, so the search falls back to the city.
const mapQuery = (address) => {
  const street = address?.street?.trim();
  const city = address?.city?.trim();
  if (!street && !city) return "";
  return [street, city, "Ethiopia"].filter(Boolean).join(", ");
};

const DeliveryMap = ({ address, delivered }) => {
  const hasPin = typeof address?.lat === "number" && typeof address?.lng === "number"; // NEW: exact pin from checkout
  const query = hasPin ? `${address.lat},${address.lng}` : mapQuery(address);
  if (!query) return null;
  const q = encodeURIComponent(query);

  return (
    <div className="mt-6 border-t border-border pt-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 font-display text-base font-semibold text-ink">
          <HiOutlineLocationMarker className="text-primary" size={18} />
          {delivered ? "Delivered to" : "Delivery Location"}
        </p>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${q}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          Open in Maps <HiOutlineExternalLink size={13} />
        </a>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-blush">
        {hasPin ? (
          <PinMap lat={address.lat} lng={address.lng} />
        ) : (
          <iframe
            title="Delivery location map"
            src={`https://maps.google.com/maps?q=${q}&z=14&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-56 w-full border-0 md:h-72"
          />
        )}
      </div>
      <p className="mt-2 text-[11px] text-stone">
        {hasPin
          ? "This is the exact pin you dropped at checkout."
          : "The map is approximate and is based on the delivery address you gave."}
      </p>
    </div>
  );
};

const TrackOrder = () => {
  const { token, orders } = useContext(ShopContext);
  const [params] = useSearchParams();
  const [value, setValue] = useState(params.get("order") || "");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null); // NEW

  // NEW: clear the result and go back to the search box
  const trackAnother = () => {
    setOrder(null);
    setError("");
    setValue("");
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => inputRef.current?.focus(), 300);
  };

  const find = async (e) => {
    e?.preventDefault();
    const id = value.trim().replace(/^#/, "").toLowerCase();
    if (!id) return;
    setError("");
    setOrder(null);

    // Your own orders are already loaded, so a short number like #1A2B3C4D works too.
    const local = orders.find((o) => String(o.id).toLowerCase().startsWith(id));
    if (local) return setOrder(local);

    if (!token) return setError("Please sign in to track your order.");
    setBusy(true);
    try {
      const data = await getOrderById(id);
      if (data.success) setOrder(data.order);
      else setError("We couldn't find that order. Check the number and try again.");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const rejected = order?.status === "Payment Rejected";
  const pending = order?.status === "Pending Verification";
  const current = order ? Math.max(0, STEPS.findIndex((s) => s.key === order.status)) : 0;

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 md:px-8 md:py-16">
      <h1 className="font-display text-3xl font-semibold text-ink md:text-4xl">Track Your Order</h1>
      <p className="mt-1 text-sm text-stone">Stay updated on your order status.</p>

      <form onSubmit={find} className="mt-6 flex gap-2">
        <div className="relative flex-1">
          <HiOutlineSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-stone" size={18} />
          <input ref={inputRef} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Order #1A2B3C4D" className="yuna-input !rounded-full !pl-11" />
        </div>
        <button type="submit" disabled={busy} className="btn-rose">{busy ? "Searching…" : "Track Order"}</button>
      </form>

      {error && <p className="mt-4 rounded-xl bg-danger/10 px-4 py-2 text-sm text-danger">{error}</p>}

      {!token && !order && (
        <p className="mt-4 text-sm text-stone">
          <Link to="/login" className="font-semibold text-primary underline">Sign in</Link> to see all your orders.
        </p>
      )}

      {order && (
        <div className="mt-8 rounded-3xl border border-border bg-white p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-xl font-semibold text-ink">Order #{String(order.id).slice(0, 8).toUpperCase()}</p>
              <p className="mt-0.5 text-sm text-stone">
                <span className={`font-semibold ${order.status === "Delivered" ? "text-success" : "text-primary"}`}>{order.status}</span>
                {" · "}Placed {fmt(order.date)} · {currency} {Number(order.amount).toLocaleString()}
              </p>
            </div>
            <Link to="/orders" className="btn-outline-rose !px-5 !py-2 text-sm">
              View Details <HiArrowRight />
            </Link>
          </div>

          {rejected || pending ? (
            <p className={`mt-6 rounded-xl px-4 py-3 text-sm ${rejected ? "bg-danger/10 text-danger" : "bg-warning/10 text-warning"}`}>
              {rejected
                ? "Your bank transfer could not be verified. Please contact support."
                : "We are checking your bank transfer. This usually takes a few hours."}
            </p>
          ) : (
            <ol className="mt-8 grid grid-cols-5 gap-1">
              {STEPS.map((s, i) => {
                const done = i <= current;
                return (
                  <li key={s.key} className="relative flex flex-col items-center text-center">
                    {i > 0 && (
                      <span className={`absolute right-1/2 top-4 h-0.5 w-full ${i <= current ? "bg-primary" : "bg-border"}`} aria-hidden="true" />
                    )}
                    <span
                      className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                        done ? "border-primary bg-primary text-white" : "border-border bg-white text-stoneLight"
                      }`}
                    >
                      {done ? <HiCheck size={16} /> : <span className="text-xs">{i + 1}</span>}
                    </span>
                    <span className={`mt-2 text-[11px] font-medium leading-tight sm:text-xs ${done ? "text-ink" : "text-stone"}`}>{s.label}</span>
                    {i === 0 && <span className="mt-0.5 text-[10px] text-stone">{fmt(order.date)}</span>}
                  </li>
                );
              })}
            </ol>
          )}

          <div className="mt-8 grid gap-4 border-t border-border pt-5 text-sm sm:grid-cols-2">
            <div>
              <p className="mb-1 font-display text-base font-semibold text-ink">Delivery Info</p>
              <p className="text-ink2">{order.address?.name}</p>
              <p className="text-stone">{[order.address?.street, order.address?.city].filter(Boolean).join(", ")}</p>
              {order.address?.phone && <p className="text-stone">{order.address.phone}</p>}
            </div>
            <div>
              <p className="mb-1 font-display text-base font-semibold text-ink">Items</p>
              <ul className="space-y-0.5 text-stone">
                {(order.items || []).map((it, i) => (
                  <li key={i}>{it.quantity ?? it.qty ?? 1} × {it.name}{variantText(makeVariant(it.size, it.color))}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* NEW: map */}
          <DeliveryMap address={order.address} delivered={order.status === "Delivered"} />

          <Link to="/contact" className="btn-outline-rose mt-6 w-full !py-2.5 text-sm">Contact Support</Link>
          <button type="button" onClick={trackAnother} className="btn-rose mt-3 w-full !py-2.5 text-sm">
            Track Another Order
          </button>
        </div>
      )}
    </div>
  );
};

export default TrackOrder;