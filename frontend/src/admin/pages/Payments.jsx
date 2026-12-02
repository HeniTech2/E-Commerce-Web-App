import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { HiOutlineCash, HiOutlineClock, HiOutlineShieldCheck, HiOutlineCreditCard } from "react-icons/hi";
import { getAllOrders, verifyCBEPayment } from "../../api";
import { PageHeader, StatTile, Pill, Empty, Loading, money, fmtDate, shortId } from "../components/AdminUI";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "paid", label: "Paid" },
  { id: "pending", label: "Pending" },
  { id: "verify", label: "CBE to verify" },
  { id: "rejected", label: "Rejected" },
];

const paymentState = (o) => {
  if (o.status === "Payment Rejected") return { key: "rejected", label: "Rejected", tone: "red" };
  if (o.status === "Pending Verification") return { key: "verify", label: "Needs review", tone: "amber" };
  if (o.payment) return { key: "paid", label: "Paid", tone: "green" };
  return { key: "pending", label: "Pending", tone: "grey" };
};

const Payments = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    getAllOrders()
      .then((d) => d.success && setOrders(d.orders || []))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    let collected = 0, pending = 0, verify = 0, online = 0;
    orders.forEach((o) => {
      const s = paymentState(o).key;
      if (s === "paid") collected += o.amount || 0;
      if (s === "pending") pending += o.amount || 0;
      if (s === "verify") verify += 1;
      if (o.paymentMethod === "Chapa" && o.payment) online += 1;
    });
    return { collected, pending, verify, online };
  }, [orders]);

  const rows = orders.filter((o) => filter === "all" || paymentState(o).key === filter);

  const decide = async (o, approve) => {
    setBusy(o.id);
    const data = await verifyCBEPayment(o.id, approve);
    setBusy(null);
    if (data.success) {
      setOrders((prev) =>
        prev.map((x) =>
          x.id === o.id ? { ...x, payment: approve, status: approve ? "Order Placed" : "Payment Rejected" } : x
        )
      );
      toast.success(approve ? "Payment approved — customer notified" : "Payment rejected — customer notified");
    } else toast.error(data.message || "Something went wrong");
  };

  if (loading) return <Loading label="Loading payments…" />;

  return (
    <div className="p-4 md:p-8">
      <PageHeader title="Payments" subtitle="Every payment across Chapa, CBE transfer and cash on delivery." />

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile icon={HiOutlineCash} label="Collected" value={money(stats.collected)} />
        <StatTile icon={HiOutlineClock} label="Awaiting payment" value={money(stats.pending)} />
        <StatTile icon={HiOutlineShieldCheck} label="CBE to verify" value={stats.verify} />
        <StatTile icon={HiOutlineCreditCard} label="Chapa payments" value={stats.online} />
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              filter === f.id ? "border-primary bg-primary text-white" : "border-border bg-white text-ink2 hover:bg-blush"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <Empty>No payments in this view.</Empty>
      ) : (
        <div className="adm-card overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr>
                <th className="adm-th">Order</th>
                <th className="adm-th">Customer</th>
                <th className="adm-th">Method</th>
                <th className="adm-th">Amount</th>
                <th className="adm-th">Payment</th>
                <th className="adm-th">Date</th>
                <th className="adm-th text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => {
                const st = paymentState(o);
                return (
                  <tr key={o.id}>
                    <td className="adm-td font-medium">{shortId(o.id)}</td>
                    <td className="adm-td">{o.address?.name || "—"}</td>
                    <td className="adm-td">
                      {o.paymentMethod}
                      {o.txRef && <p className="font-mono text-[11px] text-stone">{o.txRef}</p>}
                    </td>
                    <td className="adm-td font-semibold">{money(o.amount)}</td>
                    <td className="adm-td"><Pill tone={st.tone}>{st.label}</Pill></td>
                    <td className="adm-td text-stone">{fmtDate(o.date)}</td>
                    <td className="adm-td">
                      <div className="flex justify-end gap-2">
                        {o.txProof && (
                          <a href={o.txProof} target="_blank" rel="noreferrer" className="btn-outline-rose !px-3 !py-1 text-xs">Receipt</a>
                        )}
                        {st.key === "verify" && (
                          <>
                            <button disabled={busy === o.id} onClick={() => decide(o, true)} className="btn-rose !px-3 !py-1 text-xs">Approve</button>
                            <button disabled={busy === o.id} onClick={() => decide(o, false)} className="btn-outline-rose !px-3 !py-1 text-xs">Reject</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Payments;