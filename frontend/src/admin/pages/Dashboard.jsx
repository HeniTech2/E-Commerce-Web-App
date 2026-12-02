import { useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  HiOutlineCurrencyDollar,
  HiOutlineShoppingCart,
  HiOutlineUsers,
  HiOutlineChartBar,
  HiOutlineCube,
  HiOutlineClipboardList,
  HiOutlineExclamation,
  HiOutlineCalendar,
  HiArrowUp,
  HiArrowDown,
  HiArrowRight,
} from "react-icons/hi";
import { ShopContext, currency } from "../../context/ShopContext";
import { getAllOrders, getAllUsers } from "../../api";
import { cldImage } from "../../lib/cloudinary";
import { useTheme } from "../context/ThemeContext";

const RANGES = [
  { id: "7D", days: 7, label: "Last 7 Days" },
  { id: "30D", days: 30, label: "Last 30 Days" },
  { id: "90D", days: 90, label: "Last 90 Days" },
  { id: "1Y", days: 365, label: "Last 12 Months" },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const PINK = ["#A8456A", "#C85A7C", "#E58CA6", "#F6C6D3"];

const shortId = (id = "") => `#${String(id).slice(0, 8).toUpperCase()}`;
const money = (n) => `${currency} ${Math.round(n).toLocaleString()}`;
const compact = (n) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${Math.round(n)}`;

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

// Group the system's statuses into the four slices of the donut
const statusGroup = (status) => {
  if (status === "Delivered") return "Delivered";
  if (status === "Shipped" || status === "Out for delivery") return "Shipped";
  if (status === "Order Placed" || status === "Packing") return "Processing";
  return "Pending"; // Pending Verification, Payment Rejected, anything else
};

const pct = (now, before) => {
  if (!before) return now > 0 ? 100 : 0;
  return ((now - before) / before) * 100;
};

const Delta = ({ value }) => {
  const up = value >= 0;
  return (
    <span className={`flex items-center gap-0.5 text-xs font-semibold ${up ? "text-success" : "text-danger"}`}>
      {up ? <HiArrowUp size={11} /> : <HiArrowDown size={11} />}
      {Math.abs(value).toFixed(1)}%
    </span>
  );
};

const Card = ({ title, action, children, className = "" }) => (
  <div className={`rounded-3xl border border-border bg-white p-5 shadow-card ${className}`}>
    {(title || action) && (
      <div className="mb-4 flex items-center justify-between gap-3">
        {title && <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>}
        {action}
      </div>
    )}
    {children}
  </div>
);

const ViewAll = ({ to }) => (
  <Link to={to} className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
    View All <HiArrowRight size={11} />
  </Link>
);

const StatCard = ({ icon: Icon, label, value, delta, hint }) => (
  <div
    title={hint}
    className="flex items-center gap-4 rounded-3xl border border-border bg-white p-4 shadow-card sm:p-5"
  >
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primaryLight text-primary">
      <Icon size={26} />
    </div>
    <div className="min-w-0">
      <p className="text-xs text-stone">{label}</p>
      <p className="truncate font-display text-2xl font-semibold text-ink">{value}</p>
      {delta !== undefined && <Delta value={delta} />}
    </div>
  </div>
);

const tooltipStyle = {
  fontSize: 12,
  border: "1px solid #F6DCE3",
  borderRadius: 12,
  boxShadow: "0 6px 20px -6px rgba(200,90,124,0.2)",
};

// Dashed vertical guide line that follows the mouse on the area charts
const dashedCursor = { stroke: "#C85A7C", strokeWidth: 1, strokeDasharray: "4 4" };

const Dashboard = () => {
  const { products, categories } = useContext(ShopContext);
  const { theme } = useTheme();
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30D");
  const [now] = useState(() => Date.now());

  useEffect(() => {
    Promise.all([getAllOrders(), getAllUsers()])
      .then(([o, u]) => {
        if (o?.success) setOrders(o.orders || []);
        if (u?.success) setUsers(u.users || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const days = RANGES.find((r) => r.id === range).days;

  const data = useMemo(() => {
    const valid = orders.filter((o) => o.status !== "Payment Rejected");
    const inWindow = (o, from, to) => {
      const t = new Date(o.date).getTime();
      return t >= from && t < to;
    };

    const current = valid.filter((o) => inWindow(o, now - days * DAY_MS, now + DAY_MS));
    const previous = valid.filter((o) => inWindow(o, now - 2 * days * DAY_MS, now - days * DAY_MS));

    const sum = (list) => list.reduce((s, o) => s + (o.amount || 0), 0);
    const customers = (list) => new Set(list.map((o) => o.userId).filter(Boolean)).size;

    const sales = sum(current);
    const salesPrev = sum(previous);

    // Conversion rate = registered customers who ordered in the period / all registered customers
    const totalUsers = users.length;
    const convNow = totalUsers ? (customers(current) / totalUsers) * 100 : 0;
    const convPrev = totalUsers ? (customers(previous) / totalUsers) * 100 : 0;

    // Sales over time: daily buckets for short ranges, monthly for 1Y
    const series = [];
    if (days <= 90) {
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now - i * DAY_MS);
        const key = d.toDateString();
        series.push({
          key,
          label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
          sales: 0,
        });
      }
      const byKey = Object.fromEntries(series.map((p) => [p.key, p]));
      current.forEach((o) => {
        const p = byKey[new Date(o.date).toDateString()];
        if (p) p.sales += o.amount || 0;
      });
    } else {
      for (let i = 11; i >= 0; i--) {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - i);
        series.push({
          key: `${d.getFullYear()}-${d.getMonth()}`,
          label: d.toLocaleDateString("en-GB", { month: "short" }),
          sales: 0,
        });
      }
      const byKey = Object.fromEntries(series.map((p) => [p.key, p]));
      current.forEach((o) => {
        const d = new Date(o.date);
        const p = byKey[`${d.getFullYear()}-${d.getMonth()}`];
        if (p) p.sales += o.amount || 0;
      });
    }

    // Units sold per product in a list of orders
    const soldMap = (list) => {
      const map = {};
      list.forEach((o) => {
        (Array.isArray(o.items) ? o.items : []).forEach((it) => {
          const qty = it.quantity || it.qty || 1;
          const row = (map[it.id] ||= { id: it.id, name: it.name, image: it.image, price: it.price, sold: 0 });
          row.sold += qty;
        });
      });
      return map;
    };
    const nowSold = soldMap(current);
    const prevSold = soldMap(previous);

    // Top products (by units sold in the range) + growth vs the previous period
    const topProducts = Object.values(nowSold)
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5)
      .map((p) => ({ ...p, growth: pct(p.sold, prevSold[p.id]?.sold || 0) }));

    // Orders status donut (all valid + rejected, within range)
    const inRange = orders.filter((o) => inWindow(o, now - days * DAY_MS, now + DAY_MS));
    const groups = { Delivered: 0, Processing: 0, Shipped: 0, Pending: 0 };
    inRange.forEach((o) => {
      groups[statusGroup(o.status)] += 1;
    });
    const statusData = Object.entries(groups).map(([name, value]) => ({ name, value }));

    // Sales by category (needs product -> category lookup)
    const catById = Object.fromEntries((products || []).map((p) => [p.id || p._id, p.category]));
    const catTotals = {};
    current.forEach((o) => {
      (Array.isArray(o.items) ? o.items : []).forEach((it) => {
        const cat = catById[it.id];
        if (!cat) return;
        catTotals[cat] = (catTotals[cat] || 0) + (it.price || 0) * (it.quantity || it.qty || 1);
      });
    });
    const categoryData = (categories || [])
      .map((c) => ({ name: c.label, value: catTotals[c.id] || 0 }))
      .sort((a, b) => b.value - a.value);

    // Customer growth: cumulative customers by month of their first order
    const first = {};
    valid.forEach((o) => {
      const t = new Date(o.date).getTime();
      if (o.userId && (!first[o.userId] || t < first[o.userId])) first[o.userId] = t;
    });
    const growth = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
      growth.push({
        label: d.toLocaleDateString("en-GB", { month: "short" }),
        customers: Object.values(first).filter((t) => t < end).length,
      });
    }

    // Recent customers: real accounts (name + email) ordered by latest activity
    const lastOrderBy = {};
    valid.forEach((o) => {
      const t = new Date(o.date).getTime();
      if (o.userId && (!lastOrderBy[o.userId] || t > lastOrderBy[o.userId])) lastOrderBy[o.userId] = t;
    });
    let recentCustomers = users
      .map((u) => {
        const joined = new Date(u.createdAt).getTime();
        const lastOrder = lastOrderBy[u.id] || 0;
        const active = (lastOrder && now - lastOrder < 90 * DAY_MS) || now - joined < 30 * DAY_MS;
        return {
          key: u.id,
          name: u.name || "Customer",
          email: u.email || "",
          last: Math.max(lastOrder, joined),
          active,
        };
      })
      .sort((a, b) => b.last - a.last)
      .slice(0, 6);

    // Fallback when the user list is not available: build from order addresses
    if (recentCustomers.length === 0) {
      const seen = new Map();
      [...valid]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .forEach((o) => {
          const key = o.userId || o.address?.phone || o.id;
          if (!seen.has(key)) {
            seen.set(key, {
              key,
              name: o.address?.name || "Customer",
              email: o.address?.phone || "",
              last: new Date(o.date).getTime(),
              active: true,
            });
          }
        });
      recentCustomers = [...seen.values()].slice(0, 6);
    }

    const recentOrders = [...orders].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

    return {
      sales,
      salesDelta: pct(sales, salesPrev),
      count: current.length,
      countDelta: pct(current.length, previous.length),
      customerCount: customers(current),
      customersDelta: pct(customers(current), customers(previous)),
      conversion: convNow,
      conversionDelta: convNow - convPrev,
      series,
      topProducts,
      statusData,
      statusTotal: inRange.length,
      categoryData,
      growth,
      recentCustomers,
      recentOrders,
    };
  }, [orders, users, products, categories, days, now]);

  const lowStock = useMemo(
    () =>
      (products || [])
        .filter((p) => p.stock <= 5)
        .sort((a, b) => a.stock - b.stock)
        .slice(0, 3),
    [products]
  );

  const brand = theme.brandName || "Yuna";

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header row */}
      <div className="mb-6 grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
                {theme.welcomeMsg || "Welcome back! 👋"}
              </h1>
              <p className="mt-1 text-sm text-ink2">Here's what's happening with your store today.</p>
            </div>

            <label className="relative">
              <span className="sr-only">Date range</span>
              <HiOutlineCalendar
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-primary"
              />
              <select
                value={range}
                onChange={(e) => setRange(e.target.value)}
                className="cursor-pointer appearance-none rounded-xl border border-border bg-white py-2.5 pl-9 pr-8 text-xs font-semibold text-ink shadow-card outline-none focus:border-primary"
              >
                {RANGES.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Stat cards */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            <StatCard icon={HiOutlineCurrencyDollar} label="Total Sales" value={money(data.sales)} delta={data.salesDelta} />
            <StatCard icon={HiOutlineShoppingCart} label="Total Orders" value={data.count.toLocaleString()} delta={data.countDelta} />
            <StatCard icon={HiOutlineUsers} label="Customers" value={data.customerCount.toLocaleString()} delta={data.customersDelta} />
            <StatCard
              icon={HiOutlineChartBar}
              label="Conversion Rate"
              value={`${data.conversion.toFixed(1)}%`}
              delta={data.conversionDelta}
              hint="Registered customers who ordered in this period ÷ all registered customers"
            />
          </div>
        </div>

        {/* Banner */}
        <div className="relative hidden overflow-hidden rounded-3xl border border-border bg-blush-gradient p-6 shadow-card xl:block">
          <span className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-accent/40 blur-2xl" />
          <span className="pointer-events-none absolute -bottom-12 right-10 h-32 w-32 rounded-full bg-primary/20 blur-2xl" />
          <div className="relative">
            <p className="font-display text-3xl text-ink">
              {brand} <span className="font-script text-primary">Admin</span>
            </p>
            <p className="mt-2 text-sm text-ink2">Manage. Grow. Succeed.</p>
            <Link to="/" className="btn-rose mt-5 !px-5 !py-2 text-xs">
              View Store <HiArrowRight />
            </Link>
          </div>
        </div>
      </div>

      {/* Sales overview + Top products + Recent orders */}
      <div className="mb-6 grid gap-5 xl:grid-cols-12">
        <Card
          className="xl:col-span-6"
          title="Sales Overview"
          action={
            <div className="flex gap-1 rounded-full bg-blush p-1 text-xs font-semibold">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setRange(r.id)}
                  className={`rounded-full px-3 py-1 transition-colors ${
                    range === r.id ? "bg-white text-primary shadow-card" : "text-stone hover:text-primary"
                  }`}
                >
                  {r.id}
                </button>
              ))}
            </div>
          }
        >
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={data.series} margin={{ left: 0, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="yunaSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C85A7C" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#C85A7C" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#C85A7C" strokeOpacity={0.1} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11 }}
                stroke="#B9A5AE"
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
                minTickGap={32}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                stroke="#B9A5AE"
                axisLine={false}
                tickLine={false}
                width={44}
                tickFormatter={compact}
              />
              <Tooltip contentStyle={tooltipStyle} cursor={dashedCursor} formatter={(v) => [money(v), "Sales"]} />
              <Area
                type="monotone"
                dataKey="sales"
                stroke="#C85A7C"
                fill="url(#yunaSales)"
                strokeWidth={2.5}
                activeDot={{ r: 5, fill: "#C85A7C", stroke: "#fff", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="xl:col-span-3" title="Top Products" action={<ViewAll to="/admin/products" />}>
          {data.topProducts.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone">No sales in this period.</p>
          ) : (
            <ol className="space-y-3">
              {data.topProducts.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blush text-[11px] font-bold text-primary">
                    {i + 1}
                  </span>
                  {p.image ? (
                    <img
                      src={cldImage(p.image, { w: 90, h: 90, crop: "fill" })}
                      alt={p.name}
                      loading="lazy"
                      className="h-11 w-11 shrink-0 rounded-xl bg-blush object-cover"
                    />
                  ) : (
                    <div className="h-11 w-11 shrink-0 rounded-xl bg-blush" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm font-semibold text-ink">{p.name}</p>
                    <p className="flex items-center gap-1.5 text-xs">
                      <span className="font-semibold text-ink">{money(p.price || 0)}</span>
                      <span className={`flex items-center gap-0.5 font-semibold ${p.growth >= 0 ? "text-success" : "text-danger"}`}>
                        {p.growth >= 0 ? <HiArrowUp size={10} /> : <HiArrowDown size={10} />}
                        {Math.abs(Math.round(p.growth))}%
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-stone">{p.sold.toLocaleString()} sold</span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="xl:col-span-3" title="Recent Orders" action={<ViewAll to="/admin/orders" />}>
          {data.recentOrders.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone">{loading ? "Loading…" : "No orders yet."}</p>
          ) : (
            <ul className="space-y-3">
              {data.recentOrders.map((o) => {
                const img = Array.isArray(o.items) ? o.items[0]?.image : null;
                return (
                  <li key={o.id} className="flex items-center gap-3">
                    {img ? (
                      <img
                        src={cldImage(img, { w: 90, h: 90, crop: "fill" })}
                        alt=""
                        loading="lazy"
                        className="h-11 w-11 shrink-0 rounded-xl bg-blush object-cover"
                      />
                    ) : (
                      <div className="h-11 w-11 shrink-0 rounded-xl bg-blush" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink" title={o.id}>
                        {shortId(o.id)}
                      </p>
                      <p className="text-xs text-stone">
                        {new Date(o.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusChip(o.status)}`}>
                      {o.status}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Status, category, growth, quick actions */}
      <div className="mb-6 grid gap-5 md:grid-cols-2 xl:grid-cols-12">
        <Card className="xl:col-span-3" title="Orders Status">
          <div className="flex items-center gap-4">
            <div className="relative h-36 w-36 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.statusTotal ? data.statusData : [{ name: "None", value: 1 }]}
                    dataKey="value"
                    innerRadius={46}
                    outerRadius={66}
                    paddingAngle={data.statusTotal ? 2 : 0}
                    stroke="none"
                  >
                    {(data.statusTotal ? data.statusData : [{ name: "None" }]).map((_, i) => (
                      <Cell key={i} fill={data.statusTotal ? PINK[i % PINK.length] : "#FBE4EA"} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-xl font-semibold text-ink">{data.statusTotal}</span>
                <span className="text-[10px] text-stone">Total Orders</span>
              </div>
            </div>
            <ul className="min-w-0 flex-1 space-y-2 text-xs">
              {data.statusData.map((s, i) => (
                <li key={s.name} className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PINK[i % PINK.length] }} />
                  <span className="flex-1 text-ink2">{s.name}</span>
                  <span className="font-semibold text-ink">
                    {data.statusTotal ? Math.round((s.value / data.statusTotal) * 100) : 0}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card className="xl:col-span-4" title="Sales by Category" action={<ViewAll to="/admin/products" />}>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={data.categoryData} margin={{ left: 0, right: 0, top: 18 }}>
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10 }}
                stroke="#B9A5AE"
                axisLine={false}
                tickLine={false}
                interval={0}
                tickFormatter={(v) => (v.length > 9 ? `${v.slice(0, 8)}…` : v)}
              />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [money(v), "Sales"]} cursor={{ fill: "#FDF2F4" }} />
              <Bar dataKey="value" fill="#F2A9BD" radius={[8, 8, 0, 0]} barSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="xl:col-span-3" title="Customer Growth" action={<ViewAll to="/admin/customers" />}>
          <ResponsiveContainer width="100%" height={190}>
            <AreaChart data={data.growth} margin={{ left: 0, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="yunaGrowth" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C85A7C" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#C85A7C" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#C85A7C" strokeOpacity={0.1} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#B9A5AE" axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} stroke="#B9A5AE" axisLine={false} tickLine={false} width={28} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} cursor={dashedCursor} formatter={(v) => [v, "Customers"]} />
              <Area
                type="monotone"
                dataKey="customers"
                stroke="#C85A7C"
                fill="url(#yunaGrowth)"
                strokeWidth={2.5}
                activeDot={{ r: 5, fill: "#C85A7C", stroke: "#fff", strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card className="xl:col-span-2" title="Quick Actions">
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { to: "/admin/products", icon: HiOutlineCube, label: "Add Product" },
              { to: "/admin/orders", icon: HiOutlineClipboardList, label: "Manage Orders" },
              { to: "/admin/customers", icon: HiOutlineUsers, label: "View Customers" },
              { to: "/admin/analytics", icon: HiOutlineChartBar, label: "Analytics" },
            ].map(({ to, icon: Icon, label }) => (
              <Link
                key={label}
                to={to}
                className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-blush/60 px-2 py-3 text-center text-[11px] font-medium text-ink2 transition-colors hover:border-primary/40 hover:bg-primaryLight hover:text-primary"
              >
                <Icon size={22} className="text-primary" />
                {label}
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent customers, inventory alert, banner */}
      <div className="grid gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-5" title="Recent Customers" action={<ViewAll to="/admin/customers" />}>
          {data.recentCustomers.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone">No customers yet.</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {data.recentCustomers.map((c) => (
                <li key={c.key} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primaryLight font-display text-base font-semibold text-primary">
                    {c.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{c.name}</p>
                    <p className="truncate text-xs text-stone">{c.email || "—"}</p>
                    <p className="text-[11px] text-stoneLight">
                      {new Date(c.last).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      c.active ? "bg-success/10 text-success" : "bg-blush text-stone"
                    }`}
                  >
                    {c.active ? "Active" : "Inactive"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          className="xl:col-span-4"
          title={
            <span className="flex items-center gap-2">
              <HiOutlineExclamation className="text-primary" size={20} /> Inventory Alert
            </span>
          }
          action={<ViewAll to="/admin/products" />}
        >
          {lowStock.length === 0 ? (
            <p className="py-6 text-center text-sm text-stone">All products are well stocked.</p>
          ) : (
            <ul className="space-y-3">
              {lowStock.map((p) => {
                const img = Array.isArray(p.image) ? p.image[0] : p.image;
                return (
                  <li key={p.id || p._id} className="flex items-center gap-3">
                    {img ? (
                      <img
                        src={cldImage(img, { w: 90, h: 90, crop: "fill" })}
                        alt={p.name}
                        loading="lazy"
                        className="h-11 w-11 shrink-0 rounded-xl bg-blush object-cover"
                      />
                    ) : (
                      <div className="h-11 w-11 shrink-0 rounded-xl bg-blush" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-semibold text-ink">{p.name}</p>
                      <p className={`text-xs ${p.stock <= 0 ? "text-danger" : "text-warning"}`}>
                        {p.stock <= 0 ? "Out of stock" : `Only ${p.stock} item${p.stock !== 1 ? "s" : ""} left`}
                      </p>
                    </div>
                    <Link to="/admin/products" className="btn-outline-rose !px-4 !py-1.5 text-xs">
                      Restock
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="relative hidden overflow-hidden rounded-3xl border border-border bg-blush-gradient p-6 shadow-card xl:col-span-3 xl:flex xl:flex-col xl:items-center xl:justify-center">
          <span className="pointer-events-none absolute -left-8 -top-8 h-36 w-36 rounded-full bg-accent/40 blur-2xl" />
          <span className="pointer-events-none absolute -bottom-10 -right-8 h-40 w-40 rounded-full bg-primary/20 blur-2xl" />
          <p className="relative text-center font-script text-4xl leading-tight text-plum">
            Dream Bigger,
            <br />
            Sell Better <span className="text-primary">♡</span>
          </p>
          <p className="relative mt-3 font-display text-lg font-semibold text-ink">{brand}</p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;