import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Save, AlertCircle, PackageCheck } from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';

const createIdempotencyKey = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `pur_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

export default function PurchaseFormPage() {
  const navigate = useNavigate();

  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [supplier, setSupplier] = useState('');
  const [purchaseInvoiceNumber, setPurchaseInvoiceNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [additionalCharges, setAdditionalCharges] = useState('0');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([{ product: '', quantity: '1', purchasePrice: '0' }]);
  const [idempotencyKey] = useState(() => createIdempotencyKey());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [supRes, prodRes] = await Promise.all([
          axiosInstance.get('/suppliers'),
          axiosInstance.get('/products', { params: { limit: 100 } }),
        ]);
        setSuppliers(supRes.data.suppliers || []);
        setProducts(prodRes.data.products || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load suppliers or products.');
      } finally {
        setLoading(false);
      }
    };
    loadDropdowns();
  }, []);

  const generateInvoiceNumber = () => {
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;
    setPurchaseInvoiceNumber(`PUR-${stamp}`);
  };

  const handleRowChange = (index, field, value) => {
    setItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };

      // Auto-fill product's current purchasePrice when selecting a product
      if (field === 'product') {
        const found = products.find((p) => p._id === value);
        if (found) {
          next[index].purchasePrice = String(found.purchasePrice ?? 0);
        }
      }
      return next;
    });
  };

  const addRow = () => {
    setItems((prev) => [...prev, { product: '', quantity: '1', purchasePrice: '0' }]);
  };

  const removeRow = (index) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.purchasePrice) || 0),
    0
  );
  const totalAmount = subtotal + (Number(additionalCharges) || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await axiosInstance.post('/purchases', {
        supplier,
        purchaseInvoiceNumber,
        purchaseDate,
        additionalCharges: Number(additionalCharges) || 0,
        notes,
        idempotencyKey,
        items: items.map((i) => ({
          product: i.product,
          quantity: Number(i.quantity),
          purchasePrice: Number(i.purchasePrice),
        })),
      });
      navigate('/admin/purchases');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record purchase.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading purchase form...</div>;
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <Link
          to="/admin/purchases"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline mb-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Purchases
        </Link>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-indigo-600" />
          Record Supplier Purchase
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Saving this purchase will automatically increase product stock and log inventory history.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {(suppliers.length === 0 || products.length === 0) && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          Make sure you have at least one{' '}
          <Link to="/admin/suppliers" className="font-semibold underline">
            Supplier
          </Link>{' '}
          and one{' '}
          <Link to="/admin/products/new" className="font-semibold underline">
            Product
          </Link>{' '}
          before recording a purchase.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Supplier *</label>
            <select
              required
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select Supplier</option>
              {suppliers.map((sup) => (
                <option key={sup._id} value={sup._id}>
                  {sup.supplierName} {sup.companyName ? `(${sup.companyName})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Purchase Invoice # *
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={purchaseInvoiceNumber}
                onChange={(e) => setPurchaseInvoiceNumber(e.target.value)}
                placeholder="PUR-2026-001"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm uppercase font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                onClick={generateInvoiceNumber}
                className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
              >
                Auto
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Purchase Date *
            </label>
            <input
              type="date"
              required
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Purchase Items */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Purchased Products</h2>
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Product Row
            </button>
          </div>

          <div className="space-y-3">
            {items.map((row, idx) => {
              const lineTotal =
                (Number(row.quantity) || 0) * (Number(row.purchasePrice) || 0);
              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-3 rounded-xl bg-slate-50 border border-slate-200/80"
                >
                  <div className="sm:col-span-5">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Product *
                    </label>
                    <select
                      required
                      value={row.product}
                      onChange={(e) => handleRowChange(idx, 'product', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      <option value="">Choose Product</option>
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.name} ({p.sku}) — Stock: {p.stock} {p.unit}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">Qty *</label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="1"
                      value={row.quantity}
                      onChange={(e) => handleRowChange(idx, 'quantity', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Cost (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={row.purchasePrice}
                      onChange={(e) => handleRowChange(idx, 'purchasePrice', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Line Total
                    </label>
                    <div className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-800">
                      ₹{lineTotal.toFixed(2)}
                    </div>
                  </div>

                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={items.length === 1}
                      onClick={() => removeRow(idx)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30"
                      title="Remove row"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Totals & Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-slate-200">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Transport details, bill notes..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="flex justify-between text-sm text-slate-600">
              <span>Subtotal</span>
              <strong className="text-slate-900">₹{subtotal.toFixed(2)}</strong>
            </div>

            <div className="flex items-center justify-between gap-4 text-sm text-slate-600">
              <span>Additional Charges (₹)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={additionalCharges}
                onChange={(e) => setAdditionalCharges(e.target.value)}
                className="w-28 px-2.5 py-1 rounded-lg border border-slate-300 text-sm text-right bg-white"
              />
            </div>

            <div className="flex justify-between text-base font-bold text-indigo-700 pt-2 border-t border-slate-200">
              <span>Total Purchase Amount</span>
              <span>₹{totalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting || suppliers.length === 0 || products.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 transition"
          >
            <Save className="w-4 h-4" />
            {submitting ? 'Saving Purchase...' : 'Record Purchase & Update Stock'}
          </button>
          <Link
            to="/admin/purchases"
            className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
