import React, { useState, useEffect, useCallback } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { sharedApi as axios } from "../utils/axiosInstances";
import BASE_URL from "../Config";
import { DatePicker, Select, message } from "antd";
import dayjs, { Dayjs } from "dayjs";
import {
  TrendingUp,
  Users,
  ShoppingBag,
  PackageCheck,
  AlertCircle,
  RefreshCw,
  Star,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

const { RangePicker } = DatePicker;
const { Option } = Select;

interface DailySummary {
  ordersPlaced: number;
  ordersAccepted: number;
  ordersAssigned: number;
  ordersPickedUp: number;
  ordersDelivered: number;
  ordersPending: number;
  offlineOrders: number;
  offlineRevenue: number;
  date: string;
}

interface TopProduct {
  rank: number;
  itemName: string;
  itemId: string;
  totalQuantity: number;
  orderCount: number;
  revenue: number;
}

interface TopCustomer {
  rank: number;
  userId: string;
  orderCount: number;
}

interface WeekTrend {
  date: string;
  ordersDelivered: number;
  revenue: number;
}

interface RevenueData {
  totalRevenue: number;
  orderCount: number;
  avgOrderValue: number;
  startDate: string;
  endDate: string;
}

const ANALYTICS_BASE = `${BASE_URL}/order-service/analytics`;

const StatCard = ({
  icon,
  label,
  value,
  color,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
  sub?: string;
}) => (
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex gap-4 items-start">
    <div className={`rounded-xl p-3 ${color}`}>{icon}</div>
    <div>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      <div className="text-sm font-medium text-gray-500 mt-0.5">{label}</div>
      {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
    </div>
  </div>
);

export default function AnalyticsDashboard() {
  const [summary, setSummary] = useState<DailySummary | null>(null);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [topCustomers, setTopCustomers] = useState<TopCustomer[]>([]);
  const [weekTrend, setWeekTrend] = useState<WeekTrend[]>([]);
  const [revenue, setRevenue] = useState<RevenueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [productDays, setProductDays] = useState<number>(30);
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>([
    dayjs().subtract(29, "day"),
    dayjs(),
  ]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [summaryRes, productsRes, customersRes, trendRes, revenueRes] =
        await Promise.allSettled([
          axios.get(`${ANALYTICS_BASE}/daily-summary`),
          axios.get(
            `${ANALYTICS_BASE}/top-products?days=${productDays}&limit=10`
          ),
          axios.get(`${ANALYTICS_BASE}/top-customers?limit=10`),
          axios.get(`${ANALYTICS_BASE}/week-trend`),
          axios.get(
            `${ANALYTICS_BASE}/revenue?start=${dateRange[0].format(
              "YYYY-MM-DD"
            )}&end=${dateRange[1].format("YYYY-MM-DD")}`
          ),
        ]);

      if (summaryRes.status === "fulfilled") setSummary(summaryRes.value.data);
      if (productsRes.status === "fulfilled")
        setTopProducts(productsRes.value.data);
      if (customersRes.status === "fulfilled")
        setTopCustomers(customersRes.value.data);
      if (trendRes.status === "fulfilled") setWeekTrend(trendRes.value.data);
      if (revenueRes.status === "fulfilled") setRevenue(revenueRes.value.data);

      setLastUpdated(new Date().toLocaleTimeString("en-IN"));
    } catch {
      message.error("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, [productDays, dateRange]);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 5 * 60 * 1000); // auto-refresh every 5 min
    return () => clearInterval(interval);
  }, [fetchAll]);

  const rupee = (n: number) =>
    `₹${n >= 100000 ? (n / 100000).toFixed(1) + "L" : n.toLocaleString("en-IN")}`;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Sales Analytics Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            AskOxy Ecommerce · Last updated: {lastUpdated || "—"}
          </p>
        </div>
        <button
          onClick={fetchAll}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Today's Summary */}
      <div className="mb-2">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Today's Orders
        </h2>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        <StatCard
          icon={<ShoppingBag size={20} className="text-purple-600" />}
          label="Placed"
          value={loading ? "…" : summary?.ordersPlaced ?? 0}
          color="bg-purple-50"
        />
        <StatCard
          icon={<PackageCheck size={20} className="text-blue-600" />}
          label="Accepted"
          value={loading ? "…" : summary?.ordersAccepted ?? 0}
          color="bg-blue-50"
        />
        <StatCard
          icon={<TrendingUp size={20} className="text-indigo-600" />}
          label="Assigned"
          value={loading ? "…" : summary?.ordersAssigned ?? 0}
          color="bg-indigo-50"
        />
        <StatCard
          icon={<ArrowUp size={20} className="text-orange-500" />}
          label="Picked Up"
          value={loading ? "…" : summary?.ordersPickedUp ?? 0}
          color="bg-orange-50"
        />
        <StatCard
          icon={<PackageCheck size={20} className="text-green-600" />}
          label="Delivered"
          value={loading ? "…" : summary?.ordersDelivered ?? 0}
          color="bg-green-50"
        />
        <StatCard
          icon={<AlertCircle size={20} className="text-red-500" />}
          label="Pending"
          value={loading ? "…" : summary?.ordersPending ?? 0}
          color="bg-red-50"
        />
      </div>

      {/* Revenue + Chart Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Revenue Filter */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-800 mb-4">Revenue Summary</h2>
          <div className="mb-4">
            <RangePicker
              value={dateRange}
              onChange={(vals) => {
                if (vals && vals[0] && vals[1]) {
                  setDateRange([vals[0], vals[1]]);
                }
              }}
              className="w-full"
              format="DD-MM-YYYY"
            />
          </div>
          {revenue && !loading ? (
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-gray-50">
                <span className="text-sm text-gray-500">Total Revenue</span>
                <span className="text-lg font-bold text-purple-700">
                  {rupee(revenue.totalRevenue)}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-50">
                <span className="text-sm text-gray-500">Orders Delivered</span>
                <span className="font-semibold text-gray-800">
                  {revenue.orderCount}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-gray-500">Avg Order Value</span>
                <span className="font-semibold text-green-600">
                  {rupee(revenue.avgOrderValue)}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center text-gray-400 py-6">Loading…</div>
          )}
        </div>

        {/* 7-Day Trend Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="font-semibold text-gray-800 mb-4">
            7-Day Delivery Trend
          </h2>
          {weekTrend.length > 0 && !loading ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart
                data={weekTrend.map((d) => ({
                  ...d,
                  day: dayjs(d.date).format("DD MMM"),
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: "#6b7280" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#6b7280" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: number, name: string) =>
                    name === "revenue" ? [rupee(val), "Revenue"] : [val, "Delivered"]
                  }
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid #e5e7eb",
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="ordersDelivered"
                  fill="#7C3AED"
                  radius={[4, 4, 0, 0]}
                  name="Delivered"
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-center text-gray-400 py-16">Loading…</div>
          )}
        </div>
      </div>

      {/* Top Products + Top Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">Top Selling Products</h2>
            <Select
              value={productDays}
              onChange={setProductDays}
              className="w-28"
              size="small"
            >
              <Option value={7}>Last 7d</Option>
              <Option value={30}>Last 30d</Option>
              <Option value={90}>Last 90d</Option>
            </Select>
          </div>
          {!loading && topProducts.length > 0 ? (
            <div className="space-y-2">
              {topProducts.map((p) => (
                <div
                  key={p.rank}
                  className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0"
                >
                  <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {p.rank}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-800 truncate">
                      {p.itemName}
                    </div>
                    <div className="text-xs text-gray-400">
                      {p.orderCount} orders · {p.totalQuantity} units
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-green-600 flex-shrink-0">
                    {rupee(Number(p.revenue))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-400 py-8">
              {loading ? "Loading…" : "No data for selected period"}
            </div>
          )}
        </div>

        {/* Top Customers */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">Top Customers</h2>
            <span className="text-xs text-gray-400">By total orders since May 2024</span>
          </div>
          {!loading && topCustomers.length > 0 ? (
            <div className="space-y-2">
              {topCustomers.map((c) => (
                <div
                  key={c.rank}
                  className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0"
                >
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {c.rank === 1 ? <Star size={12} /> : c.rank}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-mono text-gray-600 truncate">
                      {String(c.userId).slice(0, 8)}…
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-purple-700">
                      {c.orderCount}
                    </span>
                    <span className="text-xs text-gray-400">orders</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-400 py-8">
              {loading ? "Loading…" : "No data"}
            </div>
          )}
        </div>
      </div>

      {/* Footer note */}
      <div className="mt-6 text-center text-xs text-gray-400">
        Analytics refresh every 5 minutes automatically · Data from test database
      </div>
    </div>
  );
}
