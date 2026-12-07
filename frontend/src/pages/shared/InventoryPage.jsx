import { useEffect, useState, useCallback } from 'react';
import {
  Boxes,
  AlertTriangle,
  XCircle,
  Search,
  SlidersHorizontal,
  History,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';

export default function InventoryPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState('stock'); // 'stock' | 'history'
  const [summary, setSummary] = useState({
    totalProducts: 0,
    totalStockUnits: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
  });
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Stock adjustment modal (Admin only)
  const [adjustProduct, setAdjustProduct] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    adjustmentType: 'ADD',
    quantity: '',
    note: '',
  });
  const [adjusting, setAdjusting] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    axiosInstance
      .get('/categories')
      .then(({ data }) => setCategories(data.categories || []))
      .catch(() => {});
  }, []);

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axiosInstance.get('/inventory', {
        params: { search, category: categoryFilter, status: statusFilter },
      });
      setSummary(data.summary || {});
      setItems(data.items || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, statusFilter]);

  const fetchHistory = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const { data } = await axiosInstance.get('/inventory/transactions');
      setTransactions(data.transactions || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load stock history.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (activeTab === 'stock') {
      const timer = setTimeout(() => fetchInventory(), 250);
      return () => clearTimeout(timer);
    }
    fetchHistory();
  }, [activeTab, fetchInventory, fetchHistory]);

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustProduct) return;
    setAdjusting(true);
    setError('');
    setSuccess('');

    try {
      await axiosInstance.post('/inventory/adjust', {
        productId: adjustProduct._id,
        adjustmentType: adjustForm.adjustmentType,
        quantity: Number(adjustForm.quantity),
        note: adjustForm.note,
      });
      setSuccess(`Stock updated for "${adjustProduct.name}".`);
      setAdjustProduct(null);
      setAdjustForm({ adjustmentType: 'ADD', quantity: '', note: '' });
      fetchInventory();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to adjust stock.');
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Inventory &amp; Stock Alerts</h1>
          <p className="text-sm text-slate-500 mt-1">
            Track real-time stock quantities, low-stock warnings, and out-of-stock alerts.
          </p>
        </div>

        {isAdmin && (
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab('stock')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                activeTab === 'stock'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Stock Levels
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                activeTab === 'history'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Movement History
            </button>
          </div>
        )}
      </div>

      {/* Live Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Products</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{summary.totalProducts ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Stock Units</p>
          <p className="text-2xl font-bold text-indigo-600 mt-1">{summary.totalStockUnits ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-amber-700 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Low Stock Alerts
          </p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{summary.lowStockCount ?? 0}</p>
        </div>
        <div className="bg-white rounded-xl border border-red-200 p-4 shadow-sm">
          <p className="text-xs font-medium text-red-700 flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5" /> Out of Stock
          </p>
          <p className="text-2xl font-bold text-red-600 mt-1">{summary.outOfStockCount ?? 0}</p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {activeTab === 'stock' ? (
        <>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product or SKU..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Stock Status</option>
              <option value="low">Low Stock Alerts</option>
              <option value="out">Out of Stock</option>
              <option value="healthy">Healthy Stock</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            {loading ? (
              <div className="py-10 text-center text-sm text-slate-500">Loading inventory...</div>
            ) : items.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                <Boxes className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                No inventory items match your filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                      <th className="py-3 px-3 font-semibold">Product</th>
                      <th className="py-3 px-3 font-semibold">SKU</th>
                      <th className="py-3 px-3 font-semibold">Category</th>
                      <th className="py-3 px-3 font-semibold">Available</th>
                      <th className="py-3 px-3 font-semibold">Min Level</th>
                      <th className="py-3 px-3 font-semibold">Alert</th>
                      {isAdmin && <th className="py-3 px-3 font-semibold text-right">Adjust</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <tr key={item._id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-3 font-semibold text-slate-900">{item.name}</td>
                        <td className="py-3 px-3 font-mono text-xs text-slate-500">{item.sku}</td>
                        <td className="py-3 px-3 text-slate-600">{item.category?.name || '—'}</td>
                        <td className="py-3 px-3 font-bold text-slate-900">
                          {item.stock} {item.unit}
                        </td>
                        <td className="py-3 px-3 text-slate-500">
                          {item.minStockLevel} {item.unit}
                        </td>
                        <td className="py-3 px-3">
                          {item.stock === 0 ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700">
                              Out of Stock
                            </span>
                          ) : item.stock <= item.minStockLevel ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                              Low Stock
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                              Healthy
                            </span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setAdjustProduct(item);
                                setAdjustForm({ adjustmentType: 'ADD', quantity: '', note: '' });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                              Adjust
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        /* Stock Movement History Tab (Admin only) */
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Stock Movement Ledger
          </h2>
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">Loading history...</div>
          ) : transactions.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              No stock transactions recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-3 px-3 font-semibold">Date</th>
                    <th className="py-3 px-3 font-semibold">Product</th>
                    <th className="py-3 px-3 font-semibold">Type</th>
                    <th className="py-3 px-3 font-semibold">Change</th>
                    <th className="py-3 px-3 font-semibold">Prev → New</th>
                    <th className="py-3 px-3 font-semibold">User</th>
                    <th className="py-3 px-3 font-semibold">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((tx) => (
                    <tr key={tx._id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 text-xs text-slate-500">
                        {new Date(tx.date).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-900">
                        {tx.product?.name || 'Deleted Product'}
                        <span className="block text-xs font-mono text-slate-400">
                          {tx.product?.sku}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                          {tx.transactionType}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-3 font-bold ${
                          tx.quantityChanged >= 0 ? 'text-emerald-700' : 'text-red-600'
                        }`}
                      >
                        {tx.quantityChanged >= 0 ? `+${tx.quantityChanged}` : tx.quantityChanged}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {tx.previousStock} → <strong>{tx.newStock}</strong>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">
                        {tx.user?.fullName || '—'}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-500">{tx.note || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Manual Stock Adjustment Modal (Admin only) */}
      {adjustProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Adjust Stock</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {adjustProduct.name} (Current: {adjustProduct.stock} {adjustProduct.unit})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustProduct(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Adjustment Action
                </label>
                <select
                  value={adjustForm.adjustmentType}
                  onChange={(e) =>
                    setAdjustForm((f) => ({ ...f, adjustmentType: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="ADD">Add Stock (+)</option>
                  <option value="SUBTRACT">Deduct Stock (-)</option>
                  <option value="SET">Set Exact Stock</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Quantity ({adjustProduct.unit})
                </label>
                <input
                  type="number"
                  required
                  min={adjustForm.adjustmentType === 'SET' ? 0 : 1}
                  step="1"
                  value={adjustForm.quantity}
                  onChange={(e) => setAdjustForm((f) => ({ ...f, quantity: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reason / Note
                </label>
                <input
                  type="text"
                  value={adjustForm.note}
                  onChange={(e) => setAdjustForm((f) => ({ ...f, note: e.target.value }))}
                  placeholder="e.g., Damaged item removed, stock audit"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustProduct(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60"
                >
                  {adjusting ? 'Saving...' : 'Apply Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
