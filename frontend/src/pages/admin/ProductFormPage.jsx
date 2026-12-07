import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, AlertCircle, PackagePlus, Plus } from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';

const UNITS = ['piece', 'kg', 'gram', 'litre', 'ml', 'packet', 'box', 'dozen', 'bottle', 'other'];

export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    description: '',
    purchasePrice: '',
    sellingPrice: '',
    stock: '0',
    minStockLevel: '5',
    unit: 'piece',
    imageUrl: '',
    isActive: true,
  });

  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Quick-add category inline state
  const [showQuickCat, setShowQuickCat] = useState(false);
  const [quickCatName, setQuickCatName] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const catRes = await axiosInstance.get('/categories');
        setCategories(catRes.data.categories || []);

        if (isEdit) {
          const prodRes = await axiosInstance.get(`/products/${id}`);
          const p = prodRes.data.product;
          setFormData({
            name: p.name || '',
            sku: p.sku || '',
            category: p.category?._id || '',
            description: p.description || '',
            purchasePrice: String(p.purchasePrice ?? ''),
            sellingPrice: String(p.sellingPrice ?? ''),
            stock: String(p.stock ?? 0),
            minStockLevel: String(p.minStockLevel ?? 5),
            unit: p.unit || 'piece',
            imageUrl: p.imageUrl || '',
            isActive: p.isActive ?? true,
          });
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load form data.');
      } finally {
        setLoading(false);
      }
    };

    loadInitial();
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleQuickCategoryCreate = async () => {
    if (!quickCatName.trim()) return;
    setError('');
    setCreatingCat(true);
    try {
      const { data } = await axiosInstance.post('/categories', { name: quickCatName.trim() });
      const newCat = data.category;
      setCategories((prev) => [...prev, newCat].sort((a, b) => a.name.localeCompare(b.name)));
      setFormData((prev) => ({ ...prev, category: newCat._id }));
      setQuickCatName('');
      setShowQuickCat(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create category.');
    } finally {
      setCreatingCat(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const payload = {
      ...formData,
      purchasePrice: Number(formData.purchasePrice),
      sellingPrice: Number(formData.sellingPrice),
      stock: Number(formData.stock),
      minStockLevel: Number(formData.minStockLevel),
    };

    try {
      if (isEdit) {
        await axiosInstance.put(`/products/${id}`, payload);
      } else {
        await axiosInstance.post('/products', payload);
      }
      navigate('/admin/products');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save product.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading product...</div>;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Products
          </Link>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-indigo-600" />
            {isEdit ? 'Edit Product' : 'Add New Product'}
          </h1>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {categories.length === 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          You don&apos;t have any categories yet.{' '}
          <Link to="/admin/categories" className="font-semibold underline">
            Create a category first
          </Link>{' '}
          before adding products.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
      >
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Product Name *</label>
          <input
            type="text"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g., Basmati Rice 5kg"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">Category *</label>
              <button
                type="button"
                onClick={() => setShowQuickCat((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Quick Add
              </button>
            </div>
            <select
              name="category"
              required
              value={formData.category}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">
                {categories.length === 0 ? 'No categories yet — click Quick Add' : 'Select Category'}
              </option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>

            {showQuickCat && (
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={quickCatName}
                  onChange={(e) => setQuickCatName(e.target.value)}
                  placeholder="New category name (e.g., Groceries)"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-indigo-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  disabled={creatingCat || !quickCatName.trim()}
                  onClick={handleQuickCategoryCreate}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {creatingCat ? 'Adding...' : 'Add'}
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Unit *</label>
            <select
              name="unit"
              required
              value={formData.unit}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Purchase Price (₹) *
            </label>
            <input
              type="number"
              name="purchasePrice"
              required
              min="0"
              step="0.01"
              value={formData.purchasePrice}
              onChange={handleChange}
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Selling Price (₹) *
            </label>
            <input
              type="number"
              name="sellingPrice"
              required
              min="0"
              step="0.01"
              value={formData.sellingPrice}
              onChange={handleChange}
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Available Stock *
            </label>
            <input
              type="number"
              name="stock"
              required
              min="0"
              step="1"
              value={formData.stock}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Minimum Stock Alert Level *
            </label>
            <input
              type="number"
              name="minStockLevel"
              required
              min="0"
              step="1"
              value={formData.minStockLevel}
              onChange={handleChange}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Product Image URL (Optional)
          </label>
          <input
            type="url"
            name="imageUrl"
            value={formData.imageUrl}
            onChange={handleChange}
            placeholder="https://example.com/product.jpg"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
          <textarea
            name="description"
            rows={3}
            value={formData.description}
            onChange={handleChange}
            placeholder="Optional product notes or specifications..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {isEdit && (
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              name="isActive"
              checked={formData.isActive}
              onChange={handleChange}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Product is Active (visible for Staff &amp; Billing)
          </label>
        )}

        <div className="pt-2 flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting || categories.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 transition"
          >
            <Save className="w-4 h-4" />
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product'}
          </button>
          <Link
            to="/admin/products"
            className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
