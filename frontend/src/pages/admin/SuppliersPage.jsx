import { useEffect, useState, useCallback } from 'react';
import {
  Truck,
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import ConfirmDialog from '../../components/ConfirmDialog';

const EMPTY_FORM = {
  supplierName: '',
  companyName: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
};

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [detailData, setDetailData] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get('/suppliers', { params: { search } });
      setSuppliers(data.suppliers || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load suppliers.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => fetchSuppliers(), 250);
    return () => clearTimeout(timer);
  }, [fetchSuppliers]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      if (editingId) {
        await axiosInstance.put(`/suppliers/${editingId}`, formData);
        setSuccess('Supplier updated successfully.');
        setEditingId(null);
      } else {
        await axiosInstance.post('/suppliers', formData);
        setSuccess('Supplier added successfully.');
      }
      setFormData(EMPTY_FORM);
      fetchSuppliers();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save supplier.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (sup) => {
    setEditingId(sup._id);
    setFormData({
      supplierName: sup.supplierName || '',
      companyName: sup.companyName || '',
      phone: sup.phone || '',
      email: sup.email || '',
      address: sup.address || '',
      notes: sup.notes || '',
    });
    setError('');
    setSuccess('');
  };

  const handleViewDetails = async (sup) => {
    setLoadingDetail(true);
    setDetailData({ supplier: sup, purchases: [] });
    try {
      const { data } = await axiosInstance.get(`/suppliers/${sup._id}`);
      setDetailData({ supplier: data.supplier, purchases: data.purchases || [] });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load supplier purchase history.');
      setDetailData(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await axiosInstance.delete(`/suppliers/${deleteTarget._id}`);
      setSuccess(`Supplier "${deleteTarget.supplierName}" deleted.`);
      setDeleteTarget(null);
      fetchSuppliers();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete supplier.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Supplier Management</h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your wholesale suppliers and review their purchase history.
        </p>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add / Edit Supplier Form */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Plus className="w-5 h-5 text-indigo-600" />
              {editingId ? 'Edit Supplier' : 'Add New Supplier'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setFormData(EMPTY_FORM);
                }}
                className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Supplier Name *
              </label>
              <input
                type="text"
                required
                value={formData.supplierName}
                onChange={(e) => setFormData((p) => ({ ...p, supplierName: e.target.value }))}
                placeholder="e.g., Suresh Traders"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
              <input
                type="text"
                value={formData.companyName}
                onChange={(e) => setFormData((p) => ({ ...p, companyName: e.target.value }))}
                placeholder="e.g., Suresh Wholesale Pvt Ltd"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Phone Number *
              </label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                placeholder="9876501234"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                placeholder="vendor@example.com"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData((p) => ({ ...p, address: e.target.value }))}
                placeholder="Market Yard, Sector 4"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Payment terms, delivery schedule..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 transition"
            >
              {submitting ? 'Saving...' : editingId ? 'Update Supplier' : 'Add Supplier'}
            </button>
          </form>
        </div>

        {/* Supplier Directory */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Truck className="w-5 h-5 text-indigo-600" />
              Suppliers ({suppliers.length})
            </h2>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, company, phone..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">Loading suppliers...</div>
          ) : suppliers.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              No suppliers found. Add your first supplier using the form.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-3 px-3 font-semibold">Supplier</th>
                    <th className="py-3 px-3 font-semibold">Phone</th>
                    <th className="py-3 px-3 font-semibold">Orders</th>
                    <th className="py-3 px-3 font-semibold">Total Purchased</th>
                    <th className="py-3 px-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {suppliers.map((sup) => (
                    <tr key={sup._id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{sup.supplierName}</div>
                        <div className="text-xs text-slate-500">{sup.companyName || '—'}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{sup.phone}</td>
                      <td className="py-3 px-3 text-slate-700 font-medium">
                        {sup.purchaseCount || 0}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        ₹{Number(sup.totalPurchasedAmount || 0).toFixed(2)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleViewDetails(sup)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="View Details & Purchase History"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEdit(sup)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="Edit Supplier"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(sup)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                            title="Delete Supplier"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Supplier Details & Purchase History Modal */}
      {detailData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {detailData.supplier.supplierName}
                </h3>
                <p className="text-xs text-slate-500">
                  {detailData.supplier.companyName || 'Individual Supplier'} •{' '}
                  {detailData.supplier.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailData(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl">
              <div>
                <span className="text-slate-500">Email:</span>{' '}
                <strong className="text-slate-800">{detailData.supplier.email || '—'}</strong>
              </div>
              <div>
                <span className="text-slate-500">Address:</span>{' '}
                <strong className="text-slate-800">{detailData.supplier.address || '—'}</strong>
              </div>
              {detailData.supplier.notes && (
                <div className="sm:col-span-2">
                  <span className="text-slate-500">Notes:</span>{' '}
                  <span className="text-slate-700">{detailData.supplier.notes}</span>
                </div>
              )}
            </div>

            <div className="mt-5">
              <h4 className="text-sm font-semibold text-slate-900 mb-3">
                Supplier Purchase History ({detailData.purchases.length})
              </h4>
              {loadingDetail ? (
                <p className="text-sm text-slate-500 py-4 text-center">Loading history...</p>
              ) : detailData.purchases.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-xl">
                  No purchases recorded from this supplier yet.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase">
                      <th className="py-2 px-2">Invoice #</th>
                      <th className="py-2 px-2">Date</th>
                      <th className="py-2 px-2">Items</th>
                      <th className="py-2 px-2 text-right">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detailData.purchases.map((pur) => (
                      <tr key={pur._id}>
                        <td className="py-2 px-2 font-mono font-semibold text-indigo-700">
                          {pur.purchaseInvoiceNumber}
                        </td>
                        <td className="py-2 px-2 text-slate-600">
                          {new Date(pur.purchaseDate).toLocaleDateString()}
                        </td>
                        <td className="py-2 px-2 text-slate-600">{pur.items.length} product(s)</td>
                        <td className="py-2 px-2 text-right font-semibold text-slate-900">
                          ₹{Number(pur.totalAmount).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Supplier"
        message={`Are you sure you want to delete "${deleteTarget?.supplierName}"? Suppliers with recorded purchases cannot be deleted.`}
        confirmText="Delete Supplier"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
