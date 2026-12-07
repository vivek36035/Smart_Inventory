import { useEffect, useState, useCallback } from 'react';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Banknote,
  Receipt,
  AlertCircle,
  CheckCircle2,
  User,
  Phone,
} from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import InvoiceModal from '../../components/InvoiceModal';

const newIdempotencyKey = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `sale_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

export default function BillingPOSPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [shopConfig, setShopConfig] = useState({
    businessName: 'Smart Retail Store',
    taxPercentage: 0,
    paymentMethod: 'CASH',
  });

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState('0');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() => newIdempotencyKey());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [completedInvoice, setCompletedInvoice] = useState(null);

  useEffect(() => {
    Promise.all([axiosInstance.get('/categories'), axiosInstance.get('/sales/config')])
      .then(([catRes, cfgRes]) => {
        setCategories(catRes.data.categories || []);
        if (cfgRes.data.config) setShopConfig(cfgRes.data.config);
      })
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const { data } = await axiosInstance.get('/products', {
        params: { search, category: categoryFilter, limit: 40 },
      });
      setProducts(data.products || []);
    } catch {
      // Errors handled gracefully
    } finally {
      setLoadingProducts(false);
    }
  }, [search, categoryFilter]);

  useEffect(() => {
    const timer = setTimeout(() => fetchProducts(), 200);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const addToCart = (product) => {
    setError('');
    if (product.stock <= 0) return;

    setCart((prev) => {
      const existing = prev.find((item) => item.product === product._id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          setError(`Only ${product.stock} ${product.unit} available for "${product.name}".`);
          return prev;
        }
        return prev.map((item) =>
          item.product === product._id
            ? { ...item, quantity: item.quantity + 1, availableStock: product.stock }
            : item
        );
      }
      return [
        ...prev,
        {
          product: product._id,
          name: product.name,
          sku: product.sku,
          unit: product.unit,
          sellingPrice: product.sellingPrice,
          availableStock: product.stock,
          quantity: 1,
        },
      ];
    });
  };

  const updateCartQty = (productId, nextQty) => {
    setError('');
    setCart((prev) =>
      prev.map((item) => {
        if (item.product !== productId) return item;
        if (nextQty === '') {
          return { ...item, quantity: '' };
        }
        const parsed = parseInt(nextQty, 10);
        if (Number.isNaN(parsed)) return item;
        return { ...item, quantity: parsed };
      })
    );
  };

  const invalidCartItem = cart.find(
    (item) =>
      item.quantity === '' ||
      Number(item.quantity) < 1 ||
      Number(item.quantity) > item.availableStock
  );

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.product !== productId));
  };

  const subtotal = cart.reduce(
    (sum, item) => sum + item.sellingPrice * (Number(item.quantity) || 0),
    0
  );
  const discountNum = Math.max(0, Number(discount) || 0);
  const taxable = Math.max(0, subtotal - discountNum);
  const taxRate = Number(shopConfig.taxPercentage || 0);
  const taxAmount = taxRate > 0 ? (taxable * taxRate) / 100 : 0;
  const finalAmount = taxable + taxAmount;

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      setError('Add at least one product to the billing cart.');
      return;
    }
    if (invalidCartItem) {
      const qtyNum = Number(invalidCartItem.quantity) || 0;
      setError(
        qtyNum < 1
          ? `Enter a valid quantity (at least 1) for "${invalidCartItem.name}".`
          : `Insufficient stock for "${invalidCartItem.name}". Available: ${invalidCartItem.availableStock} ${invalidCartItem.unit}, entered: ${qtyNum} ${invalidCartItem.unit}.`
      );
      return;
    }
    if (discountNum > subtotal) {
      setError('Discount cannot exceed subtotal.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const { data } = await axiosInstance.post('/sales', {
        items: cart.map((c) => ({ product: c.product, quantity: c.quantity })),
        discount: discountNum,
        paymentMethod: 'CASH',
        customerName,
        customerPhone,
        idempotencyKey,
      });

      setCompletedInvoice({ sale: data.sale, shopInfo: data.shopInfo });
      setSuccess(data.message || 'Bill generated successfully!');
      setCart([]);
      setDiscount('0');
      setCustomerName('');
      setCustomerPhone('');
      setIdempotencyKey(newIdempotencyKey());
      fetchProducts(); // Refresh product stock counts immediately
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process bill.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900">POS Billing</h1>
          <p className="text-sm text-slate-500">
            Select products, review totals, and generate a Cash-Only invoice.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold w-fit">
          <Banknote className="w-4 h-4" />
          CASH ONLY BILLING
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Product Selection Panel */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product name or SKU..."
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
          </div>

          {loadingProducts ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              No products found matching your search.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[560px] overflow-y-auto pr-1">
              {products.map((product) => {
                const inCart = cart.find((c) => c.product === product._id);
                const outOfStock = product.stock <= 0;
                const maxReached = inCart && inCart.quantity >= product.stock;

                return (
                  <div
                    key={product._id}
                    className={`p-3.5 rounded-xl border transition flex flex-col justify-between ${
                      outOfStock
                        ? 'bg-slate-50 border-slate-200 opacity-60'
                        : 'bg-white border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-sm text-slate-900 leading-snug">
                          {product.name}
                        </p>
                        <span className="text-sm font-bold text-indigo-700 shrink-0">
                          ₹{Number(product.sellingPrice).toFixed(2)}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-400 mt-0.5">{product.sku}</p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          outOfStock
                            ? 'bg-red-50 text-red-700'
                            : product.stock <= product.minStockLevel
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {outOfStock ? 'Out of Stock' : `Stock: ${product.stock} ${product.unit}`}
                      </span>

                      <button
                        type="button"
                        disabled={outOfStock || maxReached}
                        onClick={() => addToCart(product)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-40 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {maxReached ? 'Max' : 'Add'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Billing Cart & Checkout Panel */}
        <form
          onSubmit={handleCheckout}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-5"
        >
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-indigo-600" />
                Billing Cart ({cart.length})
              </h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs text-red-600 hover:underline font-medium"
                >
                  Clear Cart
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                Select products from the left panel to start building a bill.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {cart.map((item) => {
                  const qtyNum = Number(item.quantity) || 0;
                  const exceedsStock = qtyNum > item.availableStock;
                  const invalidMin = item.quantity === '' || qtyNum < 1;

                  return (
                    <div
                      key={item.product}
                      className={`p-3 rounded-xl border ${
                        exceedsStock || invalidMin
                          ? 'bg-red-50/70 border-red-300'
                          : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            ₹{item.sellingPrice.toFixed(2)} / {item.unit} • Stock:{' '}
                            <strong>
                              {item.availableStock} {item.unit}
                            </strong>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={qtyNum <= 1}
                            onClick={() => updateCartQty(item.product, Math.max(1, qtyNum - 1))}
                            className="p-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateCartQty(item.product, e.target.value)}
                            className={`w-14 text-center py-1 rounded-md border text-xs font-semibold bg-white ${
                              exceedsStock || invalidMin
                                ? 'border-red-400 text-red-700'
                                : 'border-slate-300'
                            }`}
                          />
                          <button
                            type="button"
                            disabled={qtyNum >= item.availableStock}
                            onClick={() => updateCartQty(item.product, qtyNum + 1)}
                            className="p-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right min-w-[68px]">
                          <p className="text-sm font-bold text-slate-900">
                            ₹{(item.sellingPrice * qtyNum).toFixed(2)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product)}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {exceedsStock && (
                        <p className="mt-1.5 text-xs font-semibold text-red-600">
                          Only {item.availableStock} {item.unit} available in stock (cannot bill{' '}
                          {qtyNum} {item.unit}).
                        </p>
                      )}
                      {invalidMin && (
                        <p className="mt-1.5 text-xs font-semibold text-red-600">
                          Quantity must be at least 1.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Optional Walk-in Customer Details */}
            <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
              <p className="text-xs font-semibold text-slate-600 uppercase">
                Walk-in Customer (Optional)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Customer Name"
                    className="w-full pl-8 pr-2.5 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="Phone Number"
                    className="w-full pl-8 pr-2.5 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Bill Summary */}
          <div className="space-y-3 pt-4 border-t border-slate-200">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <strong className="text-slate-900">₹{subtotal.toFixed(2)}</strong>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>Discount (₹)</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-24 px-2 py-1 rounded-lg border border-slate-300 text-right text-sm bg-white"
                />
              </div>

              {taxRate > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Tax ({taxRate}%)</span>
                  <span>₹{taxAmount.toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between text-sm text-emerald-700 font-semibold">
                <span>Payment Method</span>
                <span>CASH</span>
              </div>

              <div className="flex justify-between text-lg font-bold text-indigo-700 pt-2 border-t border-slate-200">
                <span>Final Amount</span>
                <span>₹{finalAmount.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || cart.length === 0 || Boolean(invalidCartItem)}
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition"
            >
              <Receipt className="w-4 h-4" />
              {submitting ? 'Completing Cash Sale...' : 'Complete Cash Sale & Print Invoice'}
            </button>
          </div>
        </form>
      </div>

      {completedInvoice && (
        <InvoiceModal
          sale={completedInvoice.sale}
          shopInfo={completedInvoice.shopInfo}
          onClose={() => setCompletedInvoice(null)}
        />
      )}
    </div>
  );
}
