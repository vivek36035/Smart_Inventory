import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Receipt,
  Search,
  Eye,
  Ban,
  Plus,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import Pagination from '../../components/Pagination';
import InvoiceModal from '../../components/InvoiceModal';

export default function SalesHistoryPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const [sales, setSales] = useState([]);
  const [staffMembers, setStaffMembers] = useState([]);
  const [summary, setSummary] = useState({ completedCount: 0, totalRevenue: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [staffFilter, setStaffFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [invoiceData, setInvoiceData] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      axiosInstance
        .get('/users')
        .then(({ data }) => setStaffMembers(data.staff || []))
        .catch(() => {});
    }
  }, [isAdmin]);

  const fetchSales = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axiosInstance.get('/sales', {
        params: {
          search,
          status: statusFilter,
          staffId: staffFilter,
          startDate,
          endDate,
          page,
          limit: 10,
        },
      });
      setSales(data.sales || []);
      setSummary(data.summary || { completedCount: 0, totalRevenue: 0 });
      setPagination(data.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load sales history.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, staffFilter, startDate, endDate, page]);

  useEffect(() => {
    const timer = setTimeout(() => fetchSales(), 250);
    return () => clearTimeout(timer);
  }, [fetchSales]);

  const openInvoice = async (saleId) => {
    try {
      const { data } = await axiosInstance.get(`/sales/${saleId}`);
      setInvoiceData({ sale: data.sale, shopInfo: data.shopInfo });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load invoice details.');
    }
  };

  const handleCancelSale = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setCancelling(true);
    setError('');
    setSuccess('');

    try {
      const { data } = await axiosInstance.post(`/sales/${cancelTarget._id}/cancel`, {
        reason: cancelReason,
      });
      setSuccess(data.message);
      setCancelTarget(null);
      setCancelReason('');
      fetchSales();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel sale.');
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {isAdmin ? 'Sales Management' : 'My Sales History'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isAdmin
              ? 'View all Cash-Only bills, inspect invoices, or cancel sales with automatic stock restoration.'
              : 'View and print invoices for sales bills created by you.'}
          </p>
        </div>
        <Link
          to={isAdmin ? '/admin/billing' : '/staff/billing'}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
        >
          <Plus className="w-4 h-4" />
          New POS Bill
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Completed Sales (Filtered)</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{summary.completedCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Cash Revenue (Filtered)</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            ₹{Number(summary.totalRevenue || 0).toFixed(2)}
          </p>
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

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search invoice #, customer name or phone..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          <option value="COMPLETED">Completed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>

        {isAdmin && (
          <select
            value={staffFilter}
            onChange={(e) => {
              setStaffFilter(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
          >
            <option value="">All Staff &amp; Admin</option>
            {staffMembers.map((st) => (
              <option key={st._id} value={st._id}>
                {st.fullName}
              </option>
            ))}
          </select>
        )}

        <div className="flex gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
            title="Start Date"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs"
            title="End Date"
          />
        </div>
      </div>

      {/* Sales Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading sales...</div>
        ) : sales.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
            <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No sales found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-3 px-3 font-semibold">Invoice #</th>
                    <th className="py-3 px-3 font-semibold">Date</th>
                    <th className="py-3 px-3 font-semibold">Staff</th>
                    <th className="py-3 px-3 font-semibold">Customer</th>
                    <th className="py-3 px-3 font-semibold">Payment</th>
                    <th className="py-3 px-3 font-semibold">Total</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sales.map((sale) => (
                    <tr key={sale._id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 font-mono font-semibold text-indigo-700">
                        {sale.invoiceNumber}
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">
                        {new Date(sale.saleDate).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-slate-700">{sale.staffName}</td>
                      <td className="py-3 px-3 text-slate-600">
                        {sale.customerName || 'Walk-in'}
                        {sale.customerPhone && (
                          <span className="block text-xs text-slate-400">
                            {sale.customerPhone}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                          {sale.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        ₹{Number(sale.finalAmount).toFixed(2)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            sale.status === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {sale.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openInvoice(sale._id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="View & Print Invoice"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {isAdmin && sale.status === 'COMPLETED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setCancelTarget(sale);
                                setCancelReason('');
                              }}
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                              title="Cancel Sale & Restore Stock"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                        </div>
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

      {invoiceData && (
        <InvoiceModal
          sale={invoiceData.sale}
          shopInfo={invoiceData.shopInfo}
          onClose={() => setInvoiceData(null)}
        />
      )}

      {/* Controlled Sale Cancellation Modal (Admin Only) */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Cancel Sale {cancelTarget.invoiceNumber}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  This marks the invoice as CANCELLED and restores all item quantities to stock.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCancelSale} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Cancellation Reason *
                </label>
                <input
                  type="text"
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g., Customer returned items"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Keep Sale
                </button>
                <button
                  type="submit"
                  disabled={cancelling}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-60"
                >
                  {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
