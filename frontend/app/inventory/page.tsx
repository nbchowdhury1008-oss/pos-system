'use client';

import React, { useEffect, useState } from 'react';
import {
  Database,
  RefreshCw,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  CheckCircle,
  AlertCircle,
  X,
  Package,
  TrendingDown,
} from 'lucide-react';
import { apiClient } from '../../src/lib/api-client';
import { useAuth } from '../../src/hooks/useAuth';
import Sidebar from '../../src/components/Sidebar';

interface InventoryItem {
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  reorder_level: number;
  selling_price: number;
}

interface StockMovement {
  id: string;
  product_id: string;
  movement_type: string;
  quantity: number;
  reference: string;
  reason: string;
  created_at: string;
}

export default function InventoryPage() {
  const { isAuthenticated, isLoading, logout } = useAuth();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [lowStock, setLowStock] = useState<any[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'receive' | 'adjust'>('receive');
  const [activeTab, setActiveTab] = useState<'all' | 'low' | 'movements'>('all');
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [form, setForm] = useState({
    product_id: '',
    quantity: '',
    reason: '',
  });

  useEffect(() => {
    if (isAuthenticated) fetchData();
  }, [isAuthenticated]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [invRes, lowRes, movRes] = await Promise.allSettled([
        apiClient.get('/inventory'),
        apiClient.get('/inventory/low-stock'),
        apiClient.get('/inventory/movements'),
      ]);
      if (invRes.status === 'fulfilled') setInventory(invRes.value.data);
      if (lowRes.status === 'fulfilled') setLowStock(lowRes.value.data);
      if (movRes.status === 'fulfilled') setMovements(movRes.value.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const showNotif = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const openModal = (type: 'receive' | 'adjust') => {
    setModalType(type);
    setForm({ product_id: '', quantity: '', reason: type === 'receive' ? 'Stock received' : '' });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      product_id: form.product_id,
      quantity: parseInt(form.quantity),
      reason: form.reason,
    };
    try {
      if (modalType === 'receive') {
        await apiClient.post('/inventory/receive', payload);
        showNotif('success', `Received ${payload.quantity} units successfully.`);
      } else {
        await apiClient.post('/inventory/adjust', payload);
        showNotif('success', `Stock adjusted by ${payload.quantity} units.`);
      }
      setShowModal(false);
      fetchData();
    } catch (err: any) {
      showNotif('error', err.response?.data?.detail || 'Operation failed.');
    }
  };

  const totalItems = inventory.reduce((sum, i) => sum + i.quantity, 0);
  const totalValue = inventory.reduce(
    (sum, i) => sum + i.quantity * (i.selling_price || 0),
    0
  );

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

      {notification && (
        <div
          className={`absolute top-4 right-4 px-4 py-3 rounded-xl border flex items-center gap-2.5 shadow-2xl z-50 ${
            notification.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}
        >
          {notification.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
          <span className="text-xs font-semibold">{notification.message}</span>
        </div>
      )}

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/20 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <Database size={20} className="text-sky-400" />
            <h1 className="text-lg font-bold text-white">Inventory Management</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => openModal('receive')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 text-xs font-semibold transition-all"
            >
              <ArrowDown size={14} />
              Receive Stock
            </button>
            <button
              onClick={() => openModal('adjust')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 hover:bg-amber-500/20 text-xs font-semibold transition-all"
            >
              <ArrowUp size={14} />
              Adjust Stock
            </button>
          </div>
        </header>

        {/* Summary Cards */}
        <div className="px-6 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl glass p-4 border border-slate-800">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Total SKUs
            </p>
            <p className="text-xl font-bold font-mono text-white">{inventory.length}</p>
          </div>
          <div className="rounded-xl glass p-4 border border-slate-800">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Total Units
            </p>
            <p className="text-xl font-bold font-mono text-sky-400">{totalItems.toLocaleString()}</p>
          </div>
          <div className="rounded-xl glass p-4 border border-slate-800">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Inventory Value
            </p>
            <p className="text-xl font-bold font-mono text-emerald-400">${totalValue.toFixed(2)}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-6 flex gap-1 border-b border-slate-800/50">
          {[
            { key: 'all', label: `All Items (${inventory.length})` },
            { key: 'low', label: `Low Stock (${lowStock.length})` },
            { key: 'movements', label: `Movements (${movements.length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-4 py-2.5 text-xs font-semibold transition-all border-b-2 ${
                activeTab === tab.key
                  ? 'text-sky-400 border-sky-400'
                  : 'text-slate-500 border-transparent hover:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="flex items-center justify-center py-20 gap-2 text-slate-500">
              <RefreshCw size={16} className="animate-spin text-sky-400" />
              <span className="text-sm">Loading inventory...</span>
            </div>
          ) : activeTab === 'all' ? (
            <div className="rounded-xl border border-slate-800 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-900/60 border-b border-slate-800 text-slate-500 uppercase tracking-wider">
                    <th className="p-3.5 pl-5">Product</th>
                    <th className="p-3.5">SKU</th>
                    <th className="p-3.5 text-center">Quantity</th>
                    <th className="p-3.5 text-center">Reorder Level</th>
                    <th className="p-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {inventory.map((item) => (
                    <tr key={item.product_id} className="hover:bg-slate-900/30 transition-colors">
                      <td className="p-3.5 pl-5 font-semibold text-slate-200">
                        {item.product_name || item.product_id}
                      </td>
                      <td className="p-3.5 font-mono text-slate-400">{item.product_sku || '—'}</td>
                      <td className="p-3.5 text-center font-mono font-bold text-white">
                        {item.quantity}
                      </td>
                      <td className="p-3.5 text-center font-mono text-slate-500">
                        {item.reorder_level || '—'}
                      </td>
                      <td className="p-3.5 text-center">
                        {item.quantity <= (item.reorder_level || 0) ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            Low Stock
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            In Stock
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : activeTab === 'low' ? (
            lowStock.length === 0 ? (
              <div className="text-center py-20 text-slate-500">
                <CheckCircle size={48} className="mx-auto mb-4 text-emerald-500/40" />
                <p className="text-sm font-medium">All items are well-stocked!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {lowStock.map((item: any) => (
                  <div
                    key={item.product_id}
                    className="rounded-xl glass p-4 border border-amber-500/20 glass-hover"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle size={14} className="text-amber-400" />
                      <span className="text-xs font-bold text-amber-400">LOW STOCK</span>
                    </div>
                    <p className="text-sm font-semibold text-white">{item.product_name}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{item.product_sku}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs text-slate-400">
                        Current: <strong className="text-amber-400">{item.quantity}</strong>
                      </span>
                      <span className="text-xs text-slate-500">
                        Min: {item.reorder_level}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            movements.length === 0 ? (
              <div className="text-center py-20 text-slate-500">
                <TrendingDown size={48} className="mx-auto mb-4 text-slate-700" />
                <p className="text-sm font-medium">No stock movements yet.</p>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-900/60 border-b border-slate-800 text-slate-500 uppercase tracking-wider">
                      <th className="p-3.5 pl-5">Type</th>
                      <th className="p-3.5">Product</th>
                      <th className="p-3.5 text-center">Qty</th>
                      <th className="p-3.5">Reason</th>
                      <th className="p-3.5 text-right">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {movements.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-900/30 transition-colors">
                        <td className="p-3.5 pl-5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              m.movement_type === 'receive'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : m.movement_type === 'sale'
                                ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                                : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}
                          >
                            {m.movement_type}
                          </span>
                        </td>
                        <td className="p-3.5 font-mono text-slate-300">{m.product_id.slice(0, 8)}...</td>
                        <td className="p-3.5 text-center font-mono font-bold text-white">{m.quantity}</td>
                        <td className="p-3.5 text-slate-400">{m.reason}</td>
                        <td className="p-3.5 text-right text-slate-500">
                          {m.created_at ? new Date(m.created_at).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      </main>

      {/* Stock Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">
                {modalType === 'receive' ? 'Receive Stock' : 'Adjust Stock'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Product
                </label>
                <select
                  required
                  value={form.product_id}
                  onChange={(e) => setForm({ ...form, product_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                >
                  <option value="">Select a product...</option>
                  {inventory.map((item) => (
                    <option key={item.product_id} value={item.product_id}>
                      {item.product_name || item.product_sku || item.product_id} (Current: {item.quantity})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Quantity {modalType === 'adjust' && '(use negative to decrease)'}
                </label>
                <input
                  type="number"
                  required
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                  placeholder={modalType === 'receive' ? '50' : '-10 or 10'}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Reason
                </label>
                <input
                  required
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none"
                  placeholder="e.g. Weekly delivery, Damaged goods..."
                />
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
                  className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition-all shadow-lg text-slate-950 ${
                    modalType === 'receive'
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400'
                      : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400'
                  }`}
                >
                  {modalType === 'receive' ? 'Receive Stock' : 'Adjust Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
