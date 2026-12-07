import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Package,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import ConfirmDialog from '../../components/ConfirmDialog';
import Pagination from '../../components/Pagination';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [viewProduct, setViewProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    axiosInstance
      .get('/categories')
      .then(({ data }) => setCategories(data.categories || []))
      .catch(() => {});
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axiosInstance.get('/products', {
        params: {
          search,
          category: categoryFilter,
          stockStatus: stockFilter,
          page,
          limit: 10,
          includeInactive: 'true',
        },
      });
      setProducts(data.products || []);
      setPagination(data.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, stockFilter, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 250);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await axiosInstance.delete(`/products/${deleteTarget._id}`);
      setSuccess(`Product "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      fetchProducts();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete product.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const getStockBadge = (product) => {
    if (product.stock === 0) {
      return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700">Out of Stock</span>;
    }
    if (product.stock <= product.minStockLevel) {
      return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">Low Stock</span>;
    }
    return <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">In Stock</span>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Product Management</h1>
          <p className="text-sm text-slate-500 mt-1">
            Add, edit, search, and manage shop products with unique SKUs.
          </p>
        </div>
        <Link
          to="/admin/products/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </Link>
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

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by product name or SKU..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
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
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Stock Levels</option>
            <option value="in">In Stock (&gt; 0)</option>
            <option value="low">Low Stock Alert</option>
            <option value="out">Out of Stock (0)</option>
          </select>
        </div>
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading products...</div>
        ) : products.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
            <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No products found</p>
            <p className="text-xs text-slate-500 mt-1">
              Try adjusting your search/filters or add a new product.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-3 px-3 font-semibold">Product</th>
                    <th className="py-3 px-3 font-semibold">SKU</th>
                    <th className="py-3 px-3 font-semibold">Category</th>
                    <th className="py-3 px-3 font-semibold">Purchase</th>
                    <th className="py-3 px-3 font-semibold">Selling</th>
                    <th className="py-3 px-3 font-semibold">Stock</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr key={product._id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{product.name}</div>
                        <div className="text-xs text-slate-400">Unit: {product.unit}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-600">{product.sku}</td>
                      <td className="py-3 px-3 text-slate-600">
                        {product.category?.name || '—'}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        ₹{Number(product.purchasePrice).toFixed(2)}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        ₹{Number(product.sellingPrice).toFixed(2)}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800">
                        {product.stock} {product.unit}
                      </td>
                      <td className="py-3 px-3">{getStockBadge(product)}</td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewProduct(product)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <Link
                            to={`/admin/products/${product._id}/edit`}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="Edit Product"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600"
                            title="Delete Product"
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

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </>
        )}
      </div>

      {/* Product Details Modal */}
      {viewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-mono text-indigo-600 font-semibold">{viewProduct.sku}</p>
                <h3 className="text-lg font-bold text-slate-900">{viewProduct.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewProduct(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              {viewProduct.imageUrl && (
                <img
                  src={viewProduct.imageUrl}
                  alt={viewProduct.name}
                  className="w-full h-40 object-cover rounded-xl border border-slate-200"
                />
              )}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl">
                <div>
                  <span className="text-xs text-slate-500">Category</span>
                  <p className="font-semibold text-slate-800">{viewProduct.category?.name}</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Unit</span>
                  <p className="font-semibold text-slate-800">{viewProduct.unit}</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Purchase Price</span>
                  <p className="font-semibold text-slate-800">
                    ₹{Number(viewProduct.purchasePrice).toFixed(2)}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Selling Price</span>
                  <p className="font-semibold text-slate-800">
                    ₹{Number(viewProduct.sellingPrice).toFixed(2)}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Available Stock</span>
                  <p className="font-semibold text-slate-800">
                    {viewProduct.stock} {viewProduct.unit}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Minimum Stock Alert</span>
                  <p className="font-semibold text-slate-800">
                    {viewProduct.minStockLevel} {viewProduct.unit}
                  </p>
                </div>
              </div>
              <div>
                <span className="text-xs text-slate-500">Description</span>
                <p className="text-slate-700 mt-0.5">
                  {viewProduct.description || 'No description provided.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.sku})? Products linked to sales or purchases cannot be deleted.`}
        confirmText="Delete Product"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
