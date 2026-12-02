import { useState, useEffect, useContext } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { HiCheck, HiOutlineClipboardCopy, HiArrowRight } from "react-icons/hi";
import { ShopContext, currency } from "../context/ShopContext";
import { getOrderById } from "../api";

const CopyableRef = ({ value }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (_) {
      // Clipboard API may be unavailable — fail silently
    }
  };

  return (
    <button
      onClick={copy}
      className="flex items-center gap-1.5 rounded-full border border-border bg-blush px-3 py-1 font-mono text-xs text-ink2 transition-colors hover:border-primary/50"
      title="Click to copy"
    >
      {value}
      {copied ? (
        <HiCheck size={13} className="shrink-0 text-success" />
      ) : (
        <HiOutlineClipboardCopy size={13} className="shrink-0 text-stoneLight" />
      )}
    </button>
  );
};

const OrderSuccess = () => {
  const { state } = useLocation();
  const [searchParams] = useSearchParams();
  const { token } = useContext(ShopContext);

  const [order, setOrder] = useState(state?.order || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If we have the order from router state, no fetch needed
    if (order) return;

    // On reload or Chapa redirect, fetch by orderId query param
    const orderId = searchParams.get("orderId");
    if (!orderId || !token) return;

    setLoading(true);
    getOrderById(orderId)
      .then((data) => {
        if (data.success) setOrder(data.order);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center text-stone">
        Loading order details…
      </div>
    );
  }

  const isChapa = order?.paymentMethod === "Chapa";
  const isCBE = order?.paymentMethod === "CBE Transfer";

  const paymentLabel = order?.payment
    ? "Paid"
    : isCBE
    ? "Awaiting verification"
    : order?.paymentMethod === "COD"
    ? "Pay on delivery"
    : "Pending";

  const paymentColor = order?.payment
    ? "text-success"
    : isCBE
    ? "text-warning"
    : "text-stone";

  return (
    <div className="mx-auto max-w-2xl px-5 py-12 md:py-20">
      {/* Hero card */}
      <div className="relative overflow-hidden rounded-3xl border border-border bg-blush-gradient px-6 py-12 text-center shadow-card md:px-12">
        {/* Soft decorative petals */}
        <span className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-accent/25 blur-2xl" />
        <span className="pointer-events-none absolute -bottom-12 -right-10 h-44 w-44 rounded-full bg-primary/15 blur-2xl" />

        <div className="relative">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-soft">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-gradient text-white">
              <HiCheck size={30} />
            </span>
          </div>

          <h1 className="mb-3 font-display text-3xl font-semibold text-ink md:text-4xl">
            Order Placed Successfully!
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-ink2">
            {order
              ? `Thank you for your purchase. Your order ${order.id} has been placed successfully. We'll send updates to your phone.`
              : "Thank you for shopping with us."}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/track" className="btn-rose !py-3 text-sm">
              Track Order <HiArrowRight />
            </Link>
            <Link to="/shop" className="btn-outline-rose !py-3 text-sm">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>

      {/* Order details */}
      {order && (
        <div className="mt-6 rounded-2xl border border-border bg-white p-6 shadow-card">
          <h2 className="mb-4 font-display text-lg font-semibold text-ink">Order details</h2>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-stone">Order ID</span>
              <span className="font-mono font-medium text-ink">{order.id}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-stone">Paid via</span>
              <span className="font-medium text-ink">{order.paymentMethod}</span>
            </div>
            {isChapa && order.txRef && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-stone">Transaction ID</span>
                <CopyableRef value={order.txRef} />
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <span className="text-stone">Payment status</span>
              <span className={`font-semibold ${paymentColor}`}>{paymentLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-stone">Status</span>
              <span className="chip">{order.status}</span>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-border pt-4 text-base font-bold text-ink">
              <span>Total</span>
              <span className="text-primary">
                {currency} {order.amount?.toLocaleString()}
              </span>
            </div>
          </div>

          {isChapa && order.txRef && (
            <p className="mt-4 rounded-lg bg-blush px-3 py-2 text-xs leading-relaxed text-ink2">
              Keep this transaction ID as proof of payment. If you paid via CBE through Chapa and
              have any issue with your order, share this ID with our support team.
            </p>
          )}
          {isCBE && !order.payment && (
            <p className="mt-4 rounded-lg bg-blush px-3 py-2 text-xs leading-relaxed text-ink2">
              Thanks — your transfer details were received. We're confirming your payment now and
              will update your order status within a few hours.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default OrderSuccess;