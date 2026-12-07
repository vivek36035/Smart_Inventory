import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Eye, ClipboardList, X, AlertCircle } from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import Pagination from '../../components/Pagination';

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [summary, setSummary] = useState({ totalPurchases: 0, totalSpend: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

  const [search, setSearch] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewPurchase, setViewPurchase] = useState(null);

  useEffect(() => {
    axiosInstance
      .get('/suppliers')
      .then(({ data }) => setSuppliers(data.suppliers || []))
      .catch(() => {});
  }, []);

  const fetchPurchases = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axiosInstance.get('/purchases', {
        params: {
          search,
          supplier: supplierFilter,
          startDate,
          endDate,
          page,
          limit: 10,
        },
      });
      setPurchases(data.purchases || []);
      setSummary(data.summary || { totalPurchases: 0, totalSpend: 0 });
      setPagination(data.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load purchase history.');
    } finally {
      setLoading(false);
    }
  }, [search, supplierFilter, startDate, endDate, page]);

  useEffect(() => {
    const timer = setTimeout(() => fetchPurchases(), 250);
    return () => clearTimeout(timer);
  }, [fetchPurchases]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Purchase Management</h1>
          <p className="text-sm text-slate-500 mt-1">
            Record stock purchases from suppliers. Product stock increases automatically.
          </p>
        </div>
        <Link
          to="/admin/purchases/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
        >
          <Plus className="w-4 h-4" />
          Record Purchase
        </Link>
      </div>

      {/* Purchase Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Matching Purchases</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{summary.totalPurchases}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Purchase Spend</p>
          <p className="text-2xl font-bold text-indigo-600 mt-1">
            ₹{Number(summary.totalSpend || 0).toFixed(2)}
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search purchase invoice #..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={supplierFilter}
          onChange={(e) => {
            setSupplierFilter(e.target.value);
            setPage(1);
          }}
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Suppliers</option>
          {suppliers.map((sup) => (
            <option key={sup._id} value={sup._id}>
              {sup.supplierName}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(1);
          }}
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <input
          type="date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(1);
          }}
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Purchases Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading purchases...</div>
        ) : purchases.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
            <ClipboardList className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No purchase records found</p>
            <p className="text-xs text-slate-500 mt-1">
              Click &ldquo;Record Purchase&rdquo; to add stock from a supplier.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-3 px-3 font-semibold">Invoice #</th>
                    <th className="py-3 px-3 font-semibold">Date</th>
                    <th className="py-3 px-3 font-semibold">Supplier</th>
                    <th className="py-3 px-3 font-semibold">Items</th>
                    <th className="py-3 px-3 font-semibold">Total Amount</th>
                    <th className="py-3 px-3 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {purchases.map((pur) => (
                    <tr key={pur._id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 font-mono font-semibold text-indigo-700">
                        {pur.purchaseInvoiceNumber}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {new Date(pur.purchaseDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900">
                          {pur.supplier?.supplierName || '—'}
                        </div>
                        <div className="text-xs text-slate-400">
                          {pur.supplier?.companyName || ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{pur.items.length} product(s)</td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        ₹{Number(pur.totalAmount).toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setViewPurchase(pur)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title="View Purchase Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </>
        )}
      </div>

      {/* Purchase Detail Modal */}
      {viewPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-mono text-indigo-600 font-semibold">
                  {viewPurchase.purchaseInvoiceNumber}
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  Purchase from {viewPurchase.supplier?.supplierName}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Date: {new Date(viewPurchase.purchaseDate).toLocaleDateString()} • Recorded by{' '}
                  {viewPurchase.createdBy?.fullName || 'Admin'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewPurchase(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-2 px-2">Product</th>
                    <th className="py-2 px-2">SKU</th>
                    <th className="py-2 px-2 text-right">Qty</th>
                    <th className="py-2 px-2 text-right">Unit Cost</th>
                    <th className="py-2 px-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewPurchase.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-2 font-medium text-slate-900">{item.productName}</td>
                      <td className="py-2 px-2 font-mono text-xs text-slate-500">{item.sku}</td>
                      <td className="py-2 px-2 text-right">{item.quantity}</td>
                      <td className="py-2 px-2 text-right">
                        ₹{Number(item.purchasePrice).toFixed(2)}
                      </td>
                      <td className="py-2 px-2 text-right font-semibold">
                        ₹{Number(item.total).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-200 space-y-1.5 text-sm text-right">
              <p className="text-slate-600">
                Subtotal: <strong>₹{Number(viewPurchase.subtotal).toFixed(2)}</strong>
              </p>
              <p className="text-slate-600">
                Additional Charges:{' '}
                <strong>₹{Number(viewPurchase.additionalCharges).toFixed(2)}</strong>
              </p>
              <p className="text-base font-bold text-slate-900">
                Total Amount: ₹{Number(viewPurchase.totalAmount).toFixed(2)}
              </p>
              {viewPurchase.notes && (
                <p className="text-xs text-slate-500 text-left pt-2">
                  Notes: {viewPurchase.notes}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
