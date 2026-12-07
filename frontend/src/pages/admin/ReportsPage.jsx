import { useEffect, useState, useCallback } from 'react';
import {
  BarChart3,
  Download,
  AlertCircle,
  TrendingUp,
  Package,
  Users,
  ClipboardList,
  Wallet,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import axiosInstance from '../../api/axiosInstance';
import { exportToCsv } from '../../utils/csvExport';

const TABS = [
  { id: 'profit', label: 'Profit & Sales', icon: TrendingUp },
  { id: 'top-products', label: 'Top Products', icon: Package },
  { id: 'staff-sales', label: 'Staff-Wise Sales', icon: Users },
  { id: 'purchases', label: 'Purchases', icon: ClipboardList },
  { id: 'expenses', label: 'Expenses', icon: Wallet },
  { id: 'stock', label: 'Low / Out of Stock', icon: AlertTriangle },
];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('profit');
  const [categories, setCategories] = useState([]);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [category, setCategory] = useState('');
  const [granularity, setGranularity] = useState('daily');

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    axiosInstance
      .get('/categories')
      .then(({ data }) => setCategories(data.categories || []))
      .catch(() => {});
  }, []);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axiosInstance.get('/reports/overview', {
        params: { startDate, endDate, category, granularity },
      });
      setReport(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load business reports.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, category, granularity]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const profit = report?.profitReport || {};
  const salesTrend = report?.salesTrend || [];
  const topProducts = report?.topSellingProducts || [];
  const staffSales = report?.staffSales || [];
  const purchaseReport = report?.purchaseReport || { summary: {}, records: [] };
  const expenseReport = report?.expenseReport || { summary: {}, byCategory: [], records: [] };
  const stockReport = report?.stockReport || { lowStockProducts: [], outOfStockProducts: [] };

  const handleExportCurrentTab = () => {
    const stamp = new Date().toISOString().split('T')[0];
    if (activeTab === 'profit') {
      exportToCsv(
        `sales_profit_report_${granularity}_${stamp}.csv`,
        ['Period', 'Bills Count', 'Revenue', 'COGS', 'Gross Profit'],
        salesTrend.map((r) => [r.period, r.billsCount, r.revenue, r.cogs, r.grossProfit])
      );
    } else if (activeTab === 'top-products') {
      exportToCsv(
        `top_selling_products_${stamp}.csv`,
        ['Product Name', 'SKU', 'Quantity Sold', 'Revenue', 'Gross Profit'],
        topProducts.map((p) => [p.productName, p.sku, p.quantitySold, p.revenue, p.grossProfit])
      );
    } else if (activeTab === 'staff-sales') {
      exportToCsv(
        `staff_sales_report_${stamp}.csv`,
        ['Staff Name', 'Bills Count', 'Total Revenue'],
        staffSales.map((s) => [s.staffName, s.billsCount, s.totalRevenue])
      );
    } else if (activeTab === 'purchases') {
      exportToCsv(
        `purchase_report_${stamp}.csv`,
        ['Purchase Invoice #', 'Date', 'Supplier', 'Items Count', 'Total Amount'],
        purchaseReport.records.map((p) => [
          p.purchaseInvoiceNumber,
          new Date(p.purchaseDate).toLocaleDateString(),
          p.supplier?.supplierName || '',
          p.items?.length || 0,
          p.totalAmount,
        ])
      );
    } else if (activeTab === 'expenses') {
      exportToCsv(
        `expense_report_${stamp}.csv`,
        ['Date', 'Title', 'Category', 'Amount', 'Description'],
        expenseReport.records.map((e) => [
          new Date(e.expenseDate).toLocaleDateString(),
          e.title,
          e.category,
          e.amount,
          e.description || '',
        ])
      );
    } else if (activeTab === 'stock') {
      const combined = [...stockReport.outOfStockProducts, ...stockReport.lowStockProducts];
      exportToCsv(
        `stock_alert_report_${stamp}.csv`,
        ['Product Name', 'SKU', 'Category', 'Available Stock', 'Min Stock Level', 'Unit', 'Status'],
        combined.map((p) => [
          p.name,
          p.sku,
          p.category?.name || '',
          p.stock,
          p.minStockLevel,
          p.unit,
          p.stock === 0 ? 'OUT OF STOCK' : 'LOW STOCK',
        ])
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
            Reports &amp; Business Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Historical profit uses saved purchase cost at time of sale. Export any report to CSV.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCurrentTab}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50 transition w-fit"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">
            Sales Period (Daily / Weekly / Monthly)
          </label>
          <select
            value={granularity}
            onChange={(e) => setGranularity(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="daily">Daily Sales Report</option>
            <option value="weekly">Weekly Sales Report</option>
            <option value="monthly">Monthly Sales Report</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">
            Category (Top Products &amp; Stock)
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500 bg-white rounded-2xl border border-slate-200">
          Generating report from MongoDB...
        </div>
      ) : (
        <>
          {/* TAB 1: PROFIT & SALES */}
          {activeTab === 'profit' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Revenue ({profit.completedSalesCount} bills)</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">
                    ₹{Number(profit.revenue || 0).toFixed(2)}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Cost of Goods Sold (COGS)</p>
                  <p className="text-xl font-bold text-slate-700 mt-1">
                    ₹{Number(profit.cogs || 0).toFixed(2)}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Gross Profit (Rev - COGS)</p>
                  <p className="text-xl font-bold text-indigo-700 mt-1">
                    ₹{Number(profit.grossProfit || 0).toFixed(2)}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Operating Expenses</p>
                  <p className="text-xl font-bold text-rose-600 mt-1">
                    ₹{Number(profit.operatingExpenses || 0).toFixed(2)}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
                  <p className="text-xs text-slate-500">Estimated Net Profit</p>
                  <p
                    className={`text-xl font-bold mt-1 ${
                      (profit.estimatedNetProfit || 0) >= 0 ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    ₹{Number(profit.estimatedNetProfit || 0).toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h2 className="text-sm font-bold text-slate-900 mb-4 capitalize">
                  {granularity} Sales &amp; Gross Profit Chart
                </h2>
                {salesTrend.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">
                    No completed sales in the selected range.
                  </p>
                ) : (
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={salesTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#64748b' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="revenue" name="Revenue (₹)" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                        <Bar
                          dataKey="grossProfit"
                          name="Gross Profit (₹)"
                          fill="#10b981"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                      <th className="py-2.5 px-3">Period</th>
                      <th className="py-2.5 px-3 text-right">Bills</th>
                      <th className="py-2.5 px-3 text-right">Revenue</th>
                      <th className="py-2.5 px-3 text-right">COGS</th>
                      <th className="py-2.5 px-3 text-right">Gross Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {salesTrend.map((row) => (
                      <tr key={row.period}>
                        <td className="py-2.5 px-3 font-medium text-slate-900">{row.period}</td>
                        <td className="py-2.5 px-3 text-right text-slate-600">{row.billsCount}</td>
                        <td className="py-2.5 px-3 text-right font-semibold">
                          ₹{row.revenue.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600">
                          ₹{row.cogs.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                          ₹{row.grossProfit.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: TOP PRODUCTS */}
          {activeTab === 'top-products' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm overflow-x-auto">
              <h2 className="text-base font-bold text-slate-900 mb-4">Top Selling Products</h2>
              {topProducts.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No sales data found.</p>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-3">SKU</th>
                      <th className="py-2.5 px-3 text-right">Qty Sold</th>
                      <th className="py-2.5 px-3 text-right">Revenue</th>
                      <th className="py-2.5 px-3 text-right">Gross Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {topProducts.map((p, idx) => (
                      <tr key={p.productId || idx}>
                        <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{p.productName}</td>
                        <td className="py-2.5 px-3 font-mono text-xs text-slate-500">{p.sku}</td>
                        <td className="py-2.5 px-3 text-right font-semibold">{p.quantitySold}</td>
                        <td className="py-2.5 px-3 text-right font-semibold text-indigo-700">
                          ₹{p.revenue.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-emerald-700">
                          ₹{p.grossProfit.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB 3: STAFF-WISE SALES */}
          {activeTab === 'staff-sales' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm overflow-x-auto">
              <h2 className="text-base font-bold text-slate-900 mb-4">Staff-Wise Sales Report</h2>
              {staffSales.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No staff sales data found.</p>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                      <th className="py-2.5 px-3">Staff / Admin Name</th>
                      <th className="py-2.5 px-3 text-right">Completed Bills</th>
                      <th className="py-2.5 px-3 text-right">Total Cash Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {staffSales.map((s) => (
                      <tr key={s.staffId}>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{s.staffName}</td>
                        <td className="py-2.5 px-3 text-right text-slate-700">{s.billsCount}</td>
                        <td className="py-2.5 px-3 text-right font-bold text-indigo-700">
                          ₹{s.totalRevenue.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* TAB 4: PURCHASES REPORT */}
          {activeTab === 'purchases' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Purchase Report</h2>
                <p className="text-sm font-bold text-indigo-700">
                  Total ({purchaseReport.summary.count || 0}): ₹
                  {Number(purchaseReport.summary.totalAmount || 0).toFixed(2)}
                </p>
              </div>
              {purchaseReport.records.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No purchases in range.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                        <th className="py-2.5 px-3">Invoice #</th>
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Supplier</th>
                        <th className="py-2.5 px-3 text-right">Items</th>
                        <th className="py-2.5 px-3 text-right">Total Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {purchaseReport.records.map((pur) => (
                        <tr key={pur._id}>
                          <td className="py-2.5 px-3 font-mono font-semibold text-indigo-700">
                            {pur.purchaseInvoiceNumber}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-600">
                            {new Date(pur.purchaseDate).toLocaleDateString()}
                          </td>
                          <td className="py-2.5 px-3 text-slate-800">
                            {pur.supplier?.supplierName || '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right">{pur.items?.length || 0}</td>
                          <td className="py-2.5 px-3 text-right font-bold">
                            ₹{Number(pur.totalAmount).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: EXPENSES REPORT */}
          {activeTab === 'expenses' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">Expense Report</h2>
                <p className="text-sm font-bold text-rose-600">
                  Total ({expenseReport.summary.count || 0}): ₹
                  {Number(expenseReport.summary.totalAmount || 0).toFixed(2)}
                </p>
              </div>
              {expenseReport.records.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No expenses in range.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Title</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {expenseReport.records.map((exp) => (
                        <tr key={exp._id}>
                          <td className="py-2.5 px-3 text-xs text-slate-600">
                            {new Date(exp.expenseDate).toLocaleDateString()}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-slate-900">{exp.title}</td>
                          <td className="py-2.5 px-3 text-slate-600">{exp.category}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-rose-600">
                            ₹{Number(exp.amount).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: LOW & OUT OF STOCK REPORT */}
          {activeTab === 'stock' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-red-200 p-6 shadow-sm">
                <h2 className="text-base font-bold text-red-700 mb-3">
                  Out of Stock Products ({stockReport.outOfStockProducts.length})
                </h2>
                {stockReport.outOfStockProducts.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No out-of-stock items.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {stockReport.outOfStockProducts.map((p) => (
                      <li key={p._id} className="py-2.5 flex justify-between">
                        <span>
                          <strong className="text-slate-900">{p.name}</strong>
                          <span className="block text-xs text-slate-400">
                            {p.sku} • {p.category?.name}
                          </span>
                        </span>
                        <span className="font-bold text-red-600">0 {p.unit}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-amber-200 p-6 shadow-sm">
                <h2 className="text-base font-bold text-amber-700 mb-3">
                  Low Stock Products ({stockReport.lowStockProducts.length})
                </h2>
                {stockReport.lowStockProducts.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No low-stock items.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {stockReport.lowStockProducts.map((p) => (
                      <li key={p._id} className="py-2.5 flex justify-between">
                        <span>
                          <strong className="text-slate-900">{p.name}</strong>
                          <span className="block text-xs text-slate-400">
                            {p.sku} • {p.category?.name}
                          </span>
                        </span>
                        <span className="font-bold text-amber-700">
                          {p.stock} / {p.minStockLevel} {p.unit}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
