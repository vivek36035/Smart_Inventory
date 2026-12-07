import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCart,
  Search,
  Boxes,
  Receipt,
  IndianRupee,
  AlertTriangle,
  AlertCircle,
} from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';

export default function StaffDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    axiosInstance
      .get('/dashboard/staff')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load staff dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  const kpis = data?.kpis || {};
  const recentSales = data?.recentSales || [];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Welcome, {user?.fullName}</h1>
          <p className="text-sm text-slate-500 mt-1">
            Staff POS &amp; Inventory Workspace — live sales and stock overview.
          </p>
        </div>
        <Link
          to="/staff/billing"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
        >
          <ShoppingCart className="w-4 h-4" />
          Open POS Billing
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">Loading dashboard...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">My Today&apos;s Sales</p>
                <IndianRupee className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                ₹{Number(kpis.todaySalesAmount || 0).toFixed(2)}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {kpis.todayBillsCount ?? 0} cash bill(s) today
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">My Monthly Sales</p>
                <Receipt className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                ₹{Number(kpis.monthlySalesAmount || 0).toFixed(2)}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {kpis.monthlyBillsCount ?? 0} bill(s) this month
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Active Products</p>
                <Boxes className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 mt-1">{kpis.totalProducts ?? 0}</p>
              <p className="text-xs text-slate-400 mt-1">Available in catalog</p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">Stock Alerts</p>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-2xl font-bold text-amber-600 mt-1">
                {(kpis.lowStockCount || 0) + (kpis.outOfStockCount || 0)}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {kpis.lowStockCount ?? 0} low • {kpis.outOfStockCount ?? 0} out of stock
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link
              to="/staff/products"
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition flex items-center gap-3"
            >
              <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600">
                <Search className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Product Search</p>
                <p className="text-xs text-slate-500">Look up prices &amp; SKU</p>
              </div>
            </Link>

            <Link
              to="/staff/inventory"
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition flex items-center gap-3"
            >
              <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600">
                <Boxes className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">Inventory View</p>
                <p className="text-xs text-slate-500">Check live stock alerts</p>
              </div>
            </Link>

            <Link
              to="/staff/sales"
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-indigo-300 transition flex items-center gap-3"
            >
              <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">My Sales History</p>
                <p className="text-xs text-slate-500">Reprint past cash bills</p>
              </div>
            </Link>
          </div>

          {/* Recent Staff Sales */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-slate-900">My Recent Bills</h2>
              <Link to="/staff/sales" className="text-xs font-semibold text-indigo-600 hover:underline">
                View All
              </Link>
            </div>
            {recentSales.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-200 rounded-xl">
                You haven&apos;t created any bills yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                      <th className="py-2.5 px-3">Invoice #</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentSales.map((s) => (
                      <tr key={s._id}>
                        <td className="py-2.5 px-3 font-mono font-semibold text-indigo-700">
                          {s.invoiceNumber}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-500">
                          {new Date(s.saleDate).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {s.customerName || 'Walk-in'}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              s.status === 'COMPLETED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                          ₹{Number(s.finalAmount).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
