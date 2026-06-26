'use client';

import React, { useEffect, useState } from 'react';
import {
  Package,
  Plus,
  Search,
  Edit3,
  Trash2,
  RefreshCw,
  X,
  CheckCircle,
  AlertCircle,
  Tag,
  DollarSign,
  Box,
} from 'lucide-react';
import { apiClient } from '../../src/lib/api-client';
import { useAuth } from '../../src/hooks/useAuth';
import Sidebar from '../../src/components/Sidebar';

interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  description: string;
  category_id: string | null;
  unit: string;
  cost_price: number;
  selling_price: number;
  tax_rate: number;
  is_active: boolean;
  reorder_level: number;
  stock_quantity: number;
  created_at: string;
}

interface Category {
  id: string;
  name: string;
}

export default function ProductsPage() {
  const { isAuthenticated, isLoading, logout } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Form state
  const [form, setForm] = useState({
    name: '',
    sku: '',
    barcode: '',
    description: '',
    category_id: '',
    unit: 'pcs',
    cost_price: '',
    selling_price: '',
    tax_rate: '0',
    reorder_level: '10',
  });

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        apiClient.get('/products'),
        apiClient.get('/categories'),
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
    } catch (err) {
      console.error(err);
      showNotif('error', 'Failed to load products.');
    } finally {
      setLoading(false);
    }
  };

  const showNotif = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm({
      name: '',
      sku: '',
      barcode: '',
      description: '',
      category_id: '',
      unit: 'pcs',
      cost_price: '',
      selling_price: '',
      tax_rate: '0',
      reorder_level: '10',
    });
    setShowModal(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      sku: product.sku,
      barcode: product.barcode || '',
      description: product.description,
      category_id: product.category_id || '',
      unit: product.unit,
      cost_price: String(product.cost_price),
      selling_price: String(product.selling_price),
      tax_rate: String(product.tax_rate),
      reorder_level: String(product.reorder_level),
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      sku: form.sku,
      barcode: form.barcode || null,
      description: form.description,
      category_id: form.category_id || null,
      unit: form.unit,
      cost_price: parseFloat(form.cost_price) || 0,
      selling_price: parseFloat(form.selling_price) || 0,
      tax_rate: parseFloat(form.tax_rate) || 0,
      reorder_level: parseInt(form.reorder_level) || 10,
    };

    try {
      if (editingProduct) {
        await apiClient.patch(`/products/${editingProduct.id}`, payload);
        showNotif('success', `Product "${form.name}" updated.`);
      } else {
        await apiClient.post('/products', payload);
        showNotif('success', `Product "${form.name}" created.`);
      }
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      showNotif(
        'error',
        err.response?.data?.detail || 'Failed to save product.'
      );
    }
  };

  const filteredProducts = searchQuery
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.barcode && p.barcode.includes(searchQuery))
      )
    : products;

  const getCategoryName = (catId: string | null) => {
    if (!catId) return '—';
    const cat = categories.find((c) => c.id === catId);
    return cat ? cat.name : '—';
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        <RefreshCw size={24} className="animate-spin text-sky-400" />
      </div>
    );
  }
  if (!isAuthenticated) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950 relative">
      <Sidebar onLogout={logout} />

      {/* Floating Notification */}
      {notification && (
        <div
          className={`absolute top-4 right-4 px-4 py-3 rounded-xl border flex items-center gap-2.5 shadow-2xl z-50 ${
            notification.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          <span className="text-xs font-semibold">{notification.message}</span>
        </div>
      )}

      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/20 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <Package size={20} className="text-sky-400" />
            <h1 className="text-lg font-bold text-white">Product Management</h1>
            <span className="text-xs text-slate-500 font-mono bg-slate-900 px-2 py-0.5 rounded">
              {products.length} items
            </span>
          </div>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-slate-950 font-bold text-xs transition-all shadow-lg"
          >
            <Plus size={14} />
            Add Product
          </button>
        </header>

        {/* Search Bar */}
        <div className="px-6 py-3 border-b border-slate-800/50">
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by name, SKU, or barcode..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 pl-10 pr-4 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Products Table */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
              <RefreshCw size={16} className="animate-spin text-sky-400" />
              <span className="text-sm">Loading products...</span>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-20 text-slate-500">
              <Package size={48} className="mx-auto mb-4 text-slate-700" />
              <p className="text-sm font-medium">No products found.</p>
              <p className="text-xs text-slate-600 mt-1">
                Create your first product to get started.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-800 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-900/60 border-b border-slate-800 text-slate-500 uppercase tracking-wider">
                    <th className="p-3.5 pl-5">Product</th>
                    <th className="p-3.5">SKU / Barcode</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5 text-right">Cost</th>
                    <th className="p-3.5 text-right">Price</th>
                    <th className="p-3.5 text-center">Stock</th>
                    <th className="p-3.5 text-center">Status</th>
                    <th className="p-3.5 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {filteredProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-900/30 transition-colors"
                    >
                      <td className="p-3.5 pl-5">
                        <p className="font-semibold text-slate-200">
                          {product.name}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {product.description || 'No description'}
                        </p>
                      </td>
                      <td className="p-3.5">
                        <p className="font-mono text-slate-300">{product.sku}</p>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                          {product.barcode || '—'}
                        </p>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-1 rounded-md bg-slate-800/60 text-slate-300 text-[10px] font-medium">
                          {getCategoryName(product.category_id)}
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-mono text-slate-400">
                        ${product.cost_price.toFixed(2)}
                      </td>
                      <td className="p-3.5 text-right font-mono text-sky-400 font-semibold">
                        ${product.selling_price.toFixed(2)}
                      </td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`font-mono font-bold ${
                            product.stock_quantity <= product.reorder_level
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          {product.stock_quantity}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            product.is_active
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-slate-800 text-slate-500 border border-slate-700'
                          }`}
                        >
                          {product.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <button
                          onClick={() => openEditModal(product)}
                          className="p-1.5 rounded-lg hover:bg-sky-500/10 text-slate-500 hover:text-sky-400 transition-colors"
                          title="Edit"
                        >
                          <Edit3 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">
                {editingProduct ? 'Edit Product' : 'Create New Product'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Product Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none"
                    placeholder="e.g. Coca Cola 500ml"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    SKU *
                  </label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) =>
                      setForm({ ...form, sku: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none"
                    placeholder="e.g. BEV-COKE-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Barcode
                  </label>
                  <input
                    value={form.barcode}
                    onChange={(e) =>
                      setForm({ ...form, barcode: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none"
                    placeholder="e.g. 884912017204"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Category
                  </label>
                  <select
                    value={form.category_id}
                    onChange={(e) =>
                      setForm({ ...form, category_id: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                  >
                    <option value="">No Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Description
                </label>
                <input
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none"
                  placeholder="Short product description"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Cost Price
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.cost_price}
                    onChange={(e) =>
                      setForm({ ...form, cost_price: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Selling Price *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.selling_price}
                    onChange={(e) =>
                      setForm({ ...form, selling_price: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Tax Rate
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.tax_rate}
                    onChange={(e) =>
                      setForm({ ...form, tax_rate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                    placeholder="0.05"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Unit
                  </label>
                  <select
                    value={form.unit}
                    onChange={(e) =>
                      setForm({ ...form, unit: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                  >
                    <option value="pcs">Pieces</option>
                    <option value="kg">Kilograms</option>
                    <option value="ltr">Liters</option>
                    <option value="pack">Packs</option>
                    <option value="box">Boxes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Reorder Level
                  </label>
                  <input
                    type="number"
                    value={form.reorder_level}
                    onChange={(e) =>
                      setForm({ ...form, reorder_level: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800 font-semibold text-xs transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-slate-950 font-bold text-xs transition-all shadow-lg"
                >
                  {editingProduct ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
