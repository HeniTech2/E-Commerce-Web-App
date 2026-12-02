import { useContext, useEffect, useMemo, useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
} from "recharts";
import { HiOutlineCurrencyDollar, HiOutlineShoppingCart, HiOutlineUsers, HiOutlineReceiptTax } from "react-icons/hi";
import { ShopContext } from "../../context/ShopContext";
import { getAllOrders, getAllUsers } from "../../api";
import { PageHeader, StatTile, Card, Empty, Loading, money } from "../components/AdminUI";

const RANGES = [
  { id: 7, label: "7D" },
  { id: 30, label: "30D" },
  { id: 90, label: "90D" },
  { id: 365, label: "1Y" },
];
const DAY = 86400000;
const PINKS = ["#A8456A", "#D6618A", "#E58CA6", "#F4B6CB", "#FBD9E4"];
const tick = { fontSize: 11, fill: "#8A6F7B" };
const tip = { borderRadius: 12, border: "1px solid #F6D9E3", fontSize: 12 };

const Analytics = () => {
  const { products } = useContext(ShopContext);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getAllOrders(), getAllUsers()])
      .then(([o, u]) => {
        if (o.success) setOrders(o.orders || []);
        if (u.success) setUsers(u.users || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const data = useMemo(() => {
    const now = Date.now();
    const from = now - days * DAY;
    const inRange = orders.filter((o) => (o.date || 0) >= from && o.status !== "Payment Rejected");

    // Revenue per day (or per month for the 1Y view)
    const bucketMonthly = days > 120;
    const buckets = new Map();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now - i * DAY);
      const key = bucketMonthly ? `${d.getFullYear()}-${d.getMonth()}` : d.toDateString();
      const label = bucketMonthly
        ? d.toLocaleDateString("en-US", { month: "short" })
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      if (!buckets.has(key)) buckets.set(key, { label, revenue: 0, orders: 0 });
    }
    inRange.forEach((o) => {
      const d = new Date(o.date);
      const key = bucketMonthly ? `${d.getFullYear()}-${d.getMonth()}` : d.toDateString();
      const b = buckets.get(key);
      if (b) {
        b.revenue += o.amount || 0;
        b.orders += 1;
      }
    });

    const statusCount = {};
    inRange.forEach((o) => (statusCount[o.status] = (statusCount[o.status] || 0) + 1));

    const catSales = {};
    const productSales = {};
    inRange.forEach((o) =>
      (o.items || []).forEach((it) => {
        const qty = it.quantity ?? it.qty ?? 1;
        const line = (it.price || 0) * qty;
        const p = products.find((x) => x.id === it.id);
        const cat = p?.category || "other";
        catSales[cat] = (catSales[cat] || 0) + line;
        const row = productSales[it.id] || { name: it.name, sold: 0, revenue: 0 };
        row.sold += qty;
        row.revenue += line;
        productSales[it.id] = row;
      })
    );

    // Cumulative customers by month (last 6 months)
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i, 1);
      d.setHours(0, 0, 0, 0);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
      months.push({
        label: d.toLocaleDateString("en-US", { month: "short" }),
        customers: users.filter((u) => new Date(u.createdAt).getTime() < end).length,
      });
    }

    const revenue = inRange.reduce((s, o) => s + (o.amount || 0), 0);
    return {
      revenue,
      orderCount: inRange.length,
      avg: inRange.length ? revenue / inRange.length : 0,
      newCustomers: users.filter((u) => new Date(u.createdAt).getTime() >= from).length,
      series: [...buckets.values()],
      status: Object.entries(statusCount).map(([name, value]) => ({ name, value })),
      categories: Object.entries(catSales).map(([name, value]) => ({ name, value: Math.round(value) })).sort((a, b) => b.value - a.value).slice(0, 6),
      top: Object.values(productSales).sort((a, b) => b.sold - a.sold).slice(0, 5),
      months,
    };
  }, [orders, users, products, days]);

  if (loading) return <Loading label="Crunching your numbers…" />;

  return (
    <div className="p-4 md:p-8">
      <PageHeader title="Analytics" subtitle="How your store is performing.">
        <div className="flex rounded-full border border-border bg-white p-1">
          {RANGES.map((r) => (
            <button
              key={r.id}
              onClick={() => setDays(r.id)}
              className={`rounded-full px-4 py-1 text-sm font-medium transition-colors ${days === r.id ? "bg-primary text-white" : "text-ink2 hover:bg-blush"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile icon={HiOutlineCurrencyDollar} label="Revenue" value={money(data.revenue)} />
        <StatTile icon={HiOutlineShoppingCart} label="Orders" value={data.orderCount.toLocaleString()} />
        <StatTile icon={HiOutlineReceiptTax} label="Avg. order value" value={money(data.avg)} />
        <StatTile icon={HiOutlineUsers} label="New customers" value={data.newCustomers.toLocaleString()} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Sales overview" className="xl:col-span-2">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.series} margin={{ left: -10, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="yunaRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D6618A" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#D6618A" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#FBE9F0" vertical={false} />
                <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
                <YAxis tick={tick} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tip} formatter={(v) => [money(v), "Revenue"]} />
                <Area type="monotone" dataKey="revenue" stroke="#D6618A" strokeWidth={2.5} fill="url(#yunaRev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Orders status">
          {data.status.length === 0 ? (
            <Empty>No orders in this period.</Empty>
          ) : (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.status} dataKey="value" nameKey="name" innerRadius={52} outerRadius={78} paddingAngle={2} stroke="none">
                      {data.status.map((_, i) => <Cell key={i} fill={PINKS[i % PINKS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={tip} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 space-y-1.5 text-sm">
                {data.status.map((s, i) => (
                  <li key={s.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-ink2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: PINKS[i % PINKS.length] }} />{s.name}
                    </span>
                    <span className="font-semibold">{s.value}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card title="Sales by category">
          {data.categories.length === 0 ? (
            <Empty>No sales yet.</Empty>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.categories} margin={{ left: -10, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#FBE9F0" vertical={false} />
                  <XAxis dataKey="name" tick={tick} axisLine={false} tickLine={false} />
                  <YAxis tick={tick} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tip} formatter={(v) => [money(v), "Sales"]} />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {data.categories.map((_, i) => <Cell key={i} fill={PINKS[i % PINKS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Customer growth">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.months} margin={{ left: -10, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#FBE9F0" vertical={false} />
                <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} />
                <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tip} formatter={(v) => [v, "Customers"]} />
                <Line type="monotone" dataKey="customers" stroke="#D6618A" strokeWidth={2.5} dot={{ r: 3, fill: "#D6618A" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Top products">
          {data.top.length === 0 ? (
            <Empty>No sales yet.</Empty>
          ) : (
            <ol className="space-y-3">
              {data.top.map((p, i) => (
                <li key={p.name + i} className="flex items-center gap-3 text-sm">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primaryLight text-xs font-bold text-primary">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-medium text-ink">{p.name}</span>
                  <span className="text-xs text-stone">{p.sold} sold</span>
                  <span className="w-24 text-right font-semibold">{money(p.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Analytics;