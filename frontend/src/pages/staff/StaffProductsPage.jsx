import { useEffect, useState, useCallback } from 'react';
import { Search, Package, Eye, X, AlertCircle } from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import Pagination from '../../components/Pagination';

export default function StaffProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewProduct, setViewProduct] = useState(null);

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
        params: { search, category: categoryFilter, stockStatus: stockFilter, page, limit: 12 },
      });
      setProducts(data.products || []);
      setPagination(data.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 });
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Product Search</h1>
        <p className="text-sm text-slate-500 mt-1">
          Search available products, check selling prices, and verify stock levels.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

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
              placeholder="Search name or SKU..."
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
            <option value="in">Available (&gt; 0)</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Searching products...</div>
        ) : products.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-slate-200 rounded-xl">
            <Package className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">No matching products found</p>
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
                    <th className="py-3 px-3 font-semibold">Selling Price</th>
                    <th className="py-3 px-3 font-semibold">Available Stock</th>
                    <th className="py-3 px-3 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr key={product._id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 font-semibold text-slate-900">{product.name}</td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-600">{product.sku}</td>
                      <td className="py-3 px-3 text-slate-600">{product.category?.name || '—'}</td>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        ₹{Number(product.sellingPrice).toFixed(2)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            product.stock === 0
                              ? 'bg-red-50 text-red-700'
                              : product.stock <= product.minStockLevel
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {product.stock} {product.unit}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setViewProduct(product)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title="View Details"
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

      {viewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6">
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
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl">
                <div>
                  <span className="text-xs text-slate-500">Category</span>
                  <p className="font-semibold text-slate-800">{viewProduct.category?.name}</p>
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
                  <span className="text-xs text-slate-500">Unit</span>
                  <p className="font-semibold text-slate-800">{viewProduct.unit}</p>
                </div>
              </div>
              <p className="text-slate-600 text-xs">
                {viewProduct.description || 'No description available.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
