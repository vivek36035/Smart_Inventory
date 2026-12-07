import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Boxes,
  IndianRupee,
  TrendingUp,
  ShoppingCart,
  AlertTriangle,
  Wallet,
  ClipboardList,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    axiosInstance
      .get('/dashboard/admin')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard data.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">
        Loading live business analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{error}</span>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const charts = data?.charts || { dailySales: [], monthlyRevenue: [], topSellingProducts: [] };
  const alerts = data?.alerts || { lowStockProducts: [], outOfStockProducts: [] };
  const recentSales = data?.recentSales || [];

  const statCards = [
    {
      label: 'Total Products',
      value: kpis.totalProducts ?? 0,
      sub: `${kpis.totalAvailableStock ?? 0} total units in stock`,
      icon: Package,
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: "Today's Sales",
      value: `₹${Number(kpis.todaySales || 0).toFixed(2)}`,
      sub: `${kpis.todayBillsCount ?? 0} cash bill(s) today`,
      icon: IndianRupee,
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Monthly Revenue',
      value: `₹${Number(kpis.monthlyRevenue || 0).toFixed(2)}`,
      sub: `${kpis.monthlyBillsCount ?? 0} bill(s) this month`,
      icon: TrendingUp,
      color: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Estimated Net Profit',
      value: `₹${Number(kpis.estimatedProfit || 0).toFixed(2)}`,
      sub: `Gross Profit: ₹${Number(kpis.grossProfit || 0).toFixed(2)}`,
      icon: Boxes,
      color:
        (kpis.estimatedProfit || 0) >= 0
          ? 'text-emerald-700 bg-emerald-50'
          : 'text-red-600 bg-red-50',
    },
    {
      label: 'Total Purchases',
      value: `₹${Number(kpis.totalPurchases || 0).toFixed(2)}`,
      sub: `${kpis.totalPurchasesCount ?? 0} supplier invoice(s)`,
      icon: ClipboardList,
      color: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Total Expenses',
      value: `₹${Number(kpis.totalExpenses || 0).toFixed(2)}`,
      sub: 'Operating expenses',
      icon: Wallet,
      color: 'text-rose-600 bg-rose-50',
    },
    {
      label: 'Low Stock Products',
      value: kpis.lowStockCount ?? 0,
      sub: 'Needs restocking soon',
      icon: AlertTriangle,
      color: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'Out of Stock',
      value: kpis.outOfStockCount ?? 0,
      sub: 'Zero quantity items',
      icon: AlertCircle,
      color: 'text-red-600 bg-red-50',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {user?.businessName || 'Shop Owner'} Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live business overview calculated directly from MongoDB records.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/billing"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
          >
            <ShoppingCart className="w-4 h-4" />
            POS Billing
          </Link>
          <Link
            to="/admin/reports"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
          >
            View Reports
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{card.value}</p>
                <p className="text-xs text-slate-400 mt-1">{card.sub}</p>
              </div>
              <div className={`p-2.5 rounded-xl shrink-0 ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Sales Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 mb-4">Daily Sales (Last 14 Days)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.dailySales}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip formatter={(val) => [`₹${Number(val).toFixed(2)}`, 'Revenue']} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#4f46e5"
                  fill="#e0e7ff"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Revenue Chart */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 mb-4">Monthly Revenue (Last 6 Months)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyRevenue}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip formatter={(val) => [`₹${Number(val).toFixed(2)}`, 'Revenue']} />
                <Bar dataKey="revenue" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Selling Products + Stock Alerts + Recent Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Selling Products */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 mb-4">Top Selling Products</h2>
          {charts.topSellingProducts.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-200 rounded-xl">
              No completed sales yet.
            </p>
          ) : (
            <div className="space-y-3">
              {charts.topSellingProducts.map((item, idx) => (
                <div
                  key={item._id || idx}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {idx + 1}. {item.productName}
                    </p>
                    <p className="text-xs text-slate-500">
                      Sold: <strong>{item.quantitySold}</strong> units
                    </p>
                  </div>
                  <p className="text-sm font-bold text-indigo-700 shrink-0">
                    ₹{Number(item.revenue).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock & Out of Stock Alerts */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Inventory Alerts</h2>
            <Link to="/admin/inventory" className="text-xs font-semibold text-indigo-600 hover:underline">
              Manage Stock
            </Link>
          </div>

          {alerts.outOfStockProducts.length === 0 && alerts.lowStockProducts.length === 0 ? (
            <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 p-4 rounded-xl text-center">
              All products have healthy stock levels.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {alerts.outOfStockProducts.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-red-50 border border-red-100 text-xs"
                >
                  <span className="font-semibold text-red-900 truncate">{p.name}</span>
                  <span className="font-bold text-red-700 shrink-0">Out (0 {p.unit})</span>
                </div>
              ))}
              {alerts.lowStockProducts.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-amber-50 border border-amber-100 text-xs"
                >
                  <span className="font-semibold text-amber-900 truncate">{p.name}</span>
                  <span className="font-bold text-amber-700 shrink-0">
                    {p.stock} / {p.minStockLevel} {p.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Sales */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Recent Sales</h2>
            <Link to="/admin/sales" className="text-xs font-semibold text-indigo-600 hover:underline">
              View All
            </Link>
          </div>

          {recentSales.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-200 rounded-xl">
              No sales recorded yet.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {recentSales.map((s) => (
                <div
                  key={s._id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs"
                >
                  <div>
                    <p className="font-mono font-semibold text-indigo-700">{s.invoiceNumber}</p>
                    <p className="text-slate-500">
                      {s.staffName} • {new Date(s.saleDate).toLocaleDateString()}
                    </p>
                  </div>
                  <p className="font-bold text-slate-900">₹{Number(s.finalAmount).toFixed(2)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
