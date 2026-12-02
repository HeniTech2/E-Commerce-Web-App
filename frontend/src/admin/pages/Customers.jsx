import { useEffect, useMemo, useState } from "react";
import { HiOutlineUsers, HiOutlineUserAdd, HiOutlineRefresh, HiOutlineCash } from "react-icons/hi";
import { getAllUsers, getAllOrders } from "../../api";
import { PageHeader, StatTile, Card, Pill, Modal, Empty, Loading, SearchBox, money, fmtDate, shortId, orderTone } from "../components/AdminUI";

const DAY = 86400000;

const Customers = () => {
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null);

  useEffect(() => {
    Promise.all([getAllUsers(), getAllOrders()])
      .then(([u, o]) => {
        if (u.success) setUsers(u.users);
        if (o.success) setOrders(o.orders || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const rows = useMemo(() => {
    const now = Date.now();
    return users.map((u) => {
      const mine = orders.filter((o) => o.userId === u.id);
      const valid = mine.filter((o) => o.status !== "Payment Rejected");
      const spent = valid.reduce((s, o) => s + (o.amount || 0), 0);
      const last = mine.reduce((m, o) => Math.max(m, o.date || 0), 0);
      const joined = new Date(u.createdAt).getTime();
      const active = (last && now - last < 90 * DAY) || now - joined < 30 * DAY;
      return { ...u, mine, spent, last, active };
    });
  }, [users, orders]);

  const stats = useMemo(() => {
    const now = Date.now();
    const buyers = rows.filter((r) => r.mine.length > 0);
    const repeat = rows.filter((r) => r.mine.length > 1).length;
    const totalSpent = rows.reduce((s, r) => s + r.spent, 0);
    return {
      total: rows.length,
      fresh: rows.filter((r) => now - new Date(r.createdAt).getTime() < 30 * DAY).length,
      repeat,
      avg: buyers.length ? totalSpent / buyers.length : 0,
    };
  }, [rows]);

  const filtered = rows.filter((r) => `${r.name} ${r.email}`.toLowerCase().includes(q.toLowerCase()));

  if (loading) return <Loading label="Loading customers…" />;

  return (
    <div className="p-4 md:p-8">
      <PageHeader title="Customers" subtitle="Everyone who has created an account on your store.">
        <SearchBox value={q} onChange={setQ} placeholder="Search name or email…" />
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile icon={HiOutlineUsers} label="Total customers" value={stats.total.toLocaleString()} />
        <StatTile icon={HiOutlineUserAdd} label="New (30 days)" value={stats.fresh.toLocaleString()} />
        <StatTile icon={HiOutlineRefresh} label="Repeat buyers" value={stats.repeat.toLocaleString()} />
        <StatTile icon={HiOutlineCash} label="Avg. spend / buyer" value={money(stats.avg)} />
      </div>

      {filtered.length === 0 ? (
        <Empty>No customers found.</Empty>
      ) : (
        <div className="adm-card overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr>
                <th className="adm-th">Customer</th>
                <th className="adm-th">Orders</th>
                <th className="adm-th">Total spent</th>
                <th className="adm-th">Joined</th>
                <th className="adm-th">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} onClick={() => setOpen(r)} className="cursor-pointer hover:bg-blush/60">
                  <td className="adm-td">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primaryLight text-sm font-bold text-primary">
                        {r.name?.[0]?.toUpperCase() || "?"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">{r.name}</p>
                        <p className="truncate text-xs text-stone">{r.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="adm-td">{r.mine.length}</td>
                  <td className="adm-td font-medium">{money(r.spent)}</td>
                  <td className="adm-td text-stone">{fmtDate(r.createdAt)}</td>
                  <td className="adm-td"><Pill tone={r.active ? "green" : "grey"}>{r.active ? "Active" : "Inactive"}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.name || ""} wide>
        {open && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <Card className="!p-3"><p className="text-xs text-stone">Orders</p><p className="font-display text-xl font-semibold">{open.mine.length}</p></Card>
              <Card className="!p-3"><p className="text-xs text-stone">Spent</p><p className="font-display text-xl font-semibold">{money(open.spent)}</p></Card>
              <Card className="!p-3"><p className="text-xs text-stone">Wishlist</p><p className="font-display text-xl font-semibold">{open.wishlist?.length || 0}</p></Card>
            </div>
            <p className="text-sm text-stone">{open.email} · joined {fmtDate(open.createdAt)}</p>
            {open.mine.length === 0 ? (
              <Empty>No orders yet.</Empty>
            ) : (
              <ul className="divide-y divide-border rounded-2xl border border-border">
                {open.mine.map((o) => (
                  <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium text-ink">{shortId(o.id)}</p>
                      <p className="text-xs text-stone">{fmtDate(o.date)}</p>
                    </div>
                    <Pill tone={orderTone(o.status)}>{o.status}</Pill>
                    <span className="font-semibold">{money(o.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Customers;