import { useState, useEffect, useMemo } from "react";
import { makeVariant, variantText } from "../../lib/productMeta";
import {
  HiOutlineClipboardCopy,
  HiCheck,
  HiOutlineShoppingCart,
  HiOutlineClock,
  HiOutlineTruck,
  HiOutlineCash,
  HiChevronRight,
  HiOutlineTrash, // NEW
  HiOutlineLocationMarker, // NEW
} from "react-icons/hi";
import { getAllOrders, updateOrderStatus, verifyCBEPayment, deleteOrders } from "../../api"; // NEW
import {
  PageHeader,
  StatTile,
  Pill,
  Modal,
  Empty,
  Loading,
  SearchBox,
  money,
  fmtDate,
  shortId,
  orderTone,
} from "../components/AdminUI";
import PinMap from "../../components/PinMap"; // NEW

const STATUSES = ["Order Placed", "Packing", "Shipped", "Out for delivery", "Delivered"];
const IN_PROGRESS = ["Packing", "Shipped", "Out for delivery"];
const FILTERS = ["All", ...STATUSES, "Pending Verification", "Payment Rejected"];

const CopyableRef = ({ value }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (_) {
      // Clipboard API may be unavailable (e.g. non-HTTPS) — fail silently
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      title="Click to copy"
      className="flex items-center gap-1.5 rounded-lg border border-border bg-blush px-2.5 py-1.5 font-mono text-xs text-ink transition-colors hover:border-primary/40"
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

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(null); // orderId being approved / rejected
  const [toast, setToast] = useState(null); // { type: "success" | "error", message }
  const [filter, setFilter] = useState("All");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState(null);
  const [selected, setSelected] = useState([]); // NEW: ids ticked for deletion
  const [confirmDelete, setConfirmDelete] = useState(false); // NEW
  const [deleting, setDeleting] = useState(false); // NEW

  // NEW: a ticked order must never stay selected when it is no longer on screen.
  // Changing the filter or the search clears the selection.
  useEffect(() => {
    setSelected([]);
  }, [filter, q]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    getAllOrders()
      .then((data) => {
        if (data.success) setOrders(data.orders || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleStatusChange = async (orderId, status) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    await updateOrderStatus(orderId, status);
  };

  const handleVerify = async (orderId, approve) => {
    setVerifying(orderId);
    const data = await verifyCBEPayment(orderId, approve);
    if (data.success) {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: approve ? "Order Placed" : "Payment Rejected", payment: approve }
            : o
        )
      );
      setToast({
        type: "success",
        message: approve
          ? "Payment approved — order confirmed and customer notified."
          : "Payment rejected — customer notified.",
      });
    } else {
      setToast({ type: "error", message: data.message || "Something went wrong. Please try again." });
    }
    setVerifying(null);
  };

  // NEW: tick / untick one order
  const toggleOne = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  // NEW: delete every ticked order (orders waiting for payment check are protected)
  const handleDelete = async () => {
    setDeleting(true);
    const data = await deleteOrders(selected);
    if (data.success) {
      const gone = new Set(selected);
      setOrders((prev) =>
        prev.filter((o) => !gone.has(o.id) || o.status === "Pending Verification")
      );
      setSelected([]);
      setToast({
        type: "success",
        message: data.skipped
          ? `${data.message}. ${data.skipped} waiting for payment check were kept.`
          : data.message,
      });
    } else {
      setToast({ type: "error", message: data.message || "Could not delete. Please try again." });
    }
    setDeleting(false);
    setConfirmDelete(false);
  };

  const stats = useMemo(() => {
    const valid = orders.filter((o) => o.status !== "Payment Rejected");
    return {
      total: orders.length,
      pending: orders.filter((o) => o.status === "Pending Verification").length,
      moving: orders.filter((o) => IN_PROGRESS.includes(o.status)).length,
      revenue: valid.reduce((s, o) => s + (o.amount || 0), 0),
    };
  }, [orders]);

  const counts = useMemo(() => {
    const c = { All: orders.length };
    orders.forEach((o) => {
      c[o.status] = (c[o.status] || 0) + 1;
    });
    return c;
  }, [orders]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter !== "All" && o.status !== filter) return false;
      if (!term) return true;
      const hay = `${o.id} ${o.address?.name || ""} ${o.address?.phone || ""} ${o.paymentMethod || ""}`.toLowerCase();
      return hay.includes(term);
    });
  }, [orders, filter, q]);

  // NEW: select-all works on the orders you can currently see (after filter / search)
  const allShownSelected = filtered.length > 0 && filtered.every((o) => selected.includes(o.id));
  const toggleAllShown = () =>
    setSelected(allShownSelected ? [] : filtered.map((o) => o.id));

  // NEW: quick helper — tick every shown order older than N days
  const selectOlderThan = (days) => {
    if (!days) return;
    const cutoff = Date.now() - Number(days) * 24 * 60 * 60 * 1000;
    setSelected(filtered.filter((o) => Number(o.date) < cutoff).map((o) => o.id));
  };

  const open = orders.find((o) => o.id === openId) || null;
  const isChapa = open?.paymentMethod === "Chapa";
  const isCbe = open?.paymentMethod === "CBE Transfer";
  const isPendingCbe = isCbe && open?.status === "Pending Verification";

  if (loading) return <Loading label="Loading orders…" />;

  return (
    <div className="p-4 md:p-8">
      {toast && (
        <div
          className={`fixed right-6 top-6 z-[60] rounded-xl px-5 py-3 text-sm font-medium text-white shadow-card ${
            toast.type === "success" ? "bg-success" : "bg-danger"
          }`}
        >
          {toast.message}
        </div>
      )}

      <PageHeader title="Orders" subtitle={`${orders.length} orders total`}>
        <SearchBox value={q} onChange={setQ} placeholder="Search order, name or phone…" />
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile icon={HiOutlineShoppingCart} label="Total orders" value={stats.total.toLocaleString()} />
        <StatTile icon={HiOutlineClock} label="Awaiting verification" value={stats.pending.toLocaleString()} />
        <StatTile icon={HiOutlineTruck} label="In progress" value={stats.moving.toLocaleString()} />
        <StatTile icon={HiOutlineCash} label="Revenue" value={money(stats.revenue)} />
      </div>

      {/* NEW: clean-up bar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select
          value=""
          onChange={(e) => selectOlderThan(e.target.value)}
          className="yuna-input !w-auto !rounded-lg !py-1.5 text-xs font-medium"
        >
          <option value="">Select old orders…</option>
          <option value="7">Older than 7 days</option>
          <option value="30">Older than 30 days</option>
          <option value="90">Older than 90 days</option>
          <option value="365">Older than 1 year</option>
        </select>
        {selected.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-1.5 rounded-lg bg-danger px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <HiOutlineTrash size={14} /> Delete selected ({selected.length})
            </button>
            <button
              type="button"
              onClick={() => setSelected([])}
              className="text-xs font-semibold text-stone hover:text-ink"
            >
              Clear selection
            </button>
          </>
        )}
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.filter((f) => f === "All" || counts[f]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === f
                ? "border-primary bg-primary text-white shadow-soft"
                : "border-border bg-white text-ink2 hover:border-primary/40"
            }`}
          >
            {f} <span className={filter === f ? "text-white/80" : "text-stone"}>({counts[f] || 0})</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Empty>
          {orders.length === 0
            ? "No orders yet — they'll show up here once customers check out."
            : "No orders match your filters."}
        </Empty>
      ) : (
        <div className="adm-card overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr>
                <th className="adm-th w-10">
                  <input
                    type="checkbox"
                    checked={allShownSelected}
                    onChange={toggleAllShown}
                    aria-label="Select all shown orders"
                    className="h-4 w-4 accent-[#d6618a]"
                  />
                </th>
                <th className="adm-th">Order</th>
                <th className="adm-th">Customer</th>
                <th className="adm-th">Payment</th>
                <th className="adm-th">Status</th>
                <th className="adm-th text-right">Total</th>
                <th className="adm-th" aria-label="Open" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => setOpenId(o.id)}
                  className="cursor-pointer hover:bg-blush/60"
                >
                  <td className="adm-td w-10" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selected.includes(o.id)}
                      onChange={() => toggleOne(o.id)}
                      aria-label={`Select order ${shortId(o.id)}`}
                      className="h-4 w-4 accent-[#d6618a]"
                    />
                  </td>
                  <td className="adm-td">
                    <div className="flex items-center gap-3">
                      {Array.isArray(o.items) && o.items[0]?.image ? (
                        <img src={o.items[0].image} alt="" className="h-11 w-9 rounded-lg object-cover" />
                      ) : (
                        <span className="flex h-11 w-9 items-center justify-center rounded-lg bg-primaryLight text-primary">
                          <HiOutlineShoppingCart size={16} />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-ink">{shortId(o.id)}</p>
                        <p className="text-xs text-stone">{fmtDate(o.date)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="adm-td">
                    <p className="truncate font-medium text-ink">{o.address?.name || "—"}</p>
                    <p className="truncate text-xs text-stone">{o.address?.phone || ""}</p>
                  </td>
                  <td className="adm-td">
                    <p className="text-ink2">{o.paymentMethod || "—"}</p>
                    <Pill tone={o.payment ? "green" : "red"}>{o.payment ? "Paid" : "Unpaid"}</Pill>
                  </td>
                  <td className="adm-td">
                    <Pill tone={orderTone(o.status)}>{o.status}</Pill>
                  </td>
                  <td className="adm-td text-right font-semibold">{money(o.amount)}</td>
                  <td className="adm-td text-right text-stoneLight">
                    <HiChevronRight size={18} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* NEW: delete confirmation */}
      <Modal
        open={confirmDelete}
        onClose={() => !deleting && setConfirmDelete(false)}
        title="Delete orders?"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              disabled={deleting}
              className="btn-outline-rose !px-4 !py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {deleting ? "Deleting…" : `Delete ${selected.length} order${selected.length === 1 ? "" : "s"}`}
            </button>
          </>
        }
      >
        <p className="text-sm text-ink2">
          You are about to permanently delete <b>{selected.length}</b> order{selected.length === 1 ? "" : "s"}.
          This cannot be undone, and the revenue and order totals will go down. Orders still waiting for a
          payment check are kept.
        </p>
      </Modal>

      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? `Order ${shortId(open.id)}` : ""} wide>
        {open && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="break-all font-mono text-xs text-stone">{open.id}</p>
                <p className="text-xs text-stone">{new Date(open.date).toLocaleString()}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone={orderTone(open.status)}>{open.status}</Pill>
                <Pill tone={open.payment ? "green" : "red"}>{open.payment ? "Paid" : "Unpaid"}</Pill>
                {!isPendingCbe && open.status !== "Payment Rejected" && (
                  <select
                    value={open.status}
                    onChange={(e) => handleStatusChange(open.id, e.target.value)}
                    className="yuna-input !w-auto !rounded-lg !py-1.5 text-xs font-medium"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* CBE transfer — screenshot + tx ID + approve / reject */}
            {isCbe && (
              <div className="rounded-2xl border border-border bg-blush p-4">
                <div className="flex flex-wrap items-start gap-4">
                  {open.txProof && (
                    <a href={open.txProof} target="_blank" rel="noopener noreferrer" className="shrink-0">
                      <img
                        src={open.txProof}
                        alt="Transfer screenshot"
                        className="h-24 w-24 rounded-xl border border-border object-cover transition-opacity hover:opacity-80"
                      />
                    </a>
                  )}
                  <div className="min-w-[180px] flex-1">
                    <p className="mb-1 text-xs text-stone">CBE transaction ID</p>
                    <p className="mb-3 font-mono text-sm font-semibold text-ink">{open.txId || "—"}</p>
                    {isPendingCbe ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleVerify(open.id, true)}
                          disabled={verifying === open.id}
                          className="rounded-lg bg-success px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                          {verifying === open.id ? "..." : "✓ Approve payment"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleVerify(open.id, false)}
                          disabled={verifying === open.id}
                          className="rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                          {verifying === open.id ? "..." : "✕ Reject"}
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-stone">
                        {open.status === "Payment Rejected" ? "This transfer was rejected." : "Verified ✓"}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Chapa transaction reference — proof of payment */}
            {isChapa && open.txRef && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-stone">Chapa transaction ref:</span>
                <CopyableRef value={open.txRef} />
                <a
                  href={`https://dashboard.chapa.co/transactions?search=${encodeURIComponent(open.txRef)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  Verify on Chapa →
                </a>
              </div>
            )}

            {/* Items */}
            {Array.isArray(open.items) && open.items.length > 0 && (
              <ul className="divide-y divide-border rounded-2xl border border-border">
                {open.items.map((it, idx) => (
                  <li key={idx} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    {it.image && <img src={it.image} alt={it.name} className="h-12 w-10 rounded-lg object-cover" />}
                    <span className="flex-1 text-ink">
                      {it.name}
                      <span className="text-xs text-stone">{variantText(makeVariant(it.size, it.color), "Size ")}</span>
                    </span>
                    <span className="text-xs text-stone">× {it.quantity}</span>
                  </li>
                ))}
              </ul>
            )}

            {/* Address */}
            {open.address && (
              <div className="rounded-2xl border border-border bg-white p-4 text-sm">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone">Delivery address</p>
                <p className="font-medium text-ink">{open.address.name}</p>
                <p className="text-stone">
                  {open.address.phone} · {open.address.street}, {open.address.city}
                </p>
                {/* NEW: exact pin the customer dropped at checkout */}
                {typeof open.address.lat === "number" && typeof open.address.lng === "number" ? (
                  <div className="mt-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1 text-xs font-semibold text-ink">
                        <HiOutlineLocationMarker className="text-primary" size={15} /> Customer pin
                      </span>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${open.address.lat},${open.address.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Open in Google Maps
                      </a>
                    </div>
                    <div className="overflow-hidden rounded-xl border border-border">
                      <PinMap lat={open.address.lat} lng={open.address.lng} className="h-48 w-full" />
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-stone">The customer did not drop a map pin.</p>
                )}
              </div>
            )}

            <div className="flex justify-between border-t border-border pt-3 text-sm">
              <span className="text-stone">{open.paymentMethod}</span>
              <span className="font-display text-lg font-semibold text-ink">{money(open.amount)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AdminOrders;