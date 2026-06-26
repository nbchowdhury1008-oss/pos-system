'use client';

import React, { useEffect, useState } from 'react';
import {
  Users,
  Search,
  Plus,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  X,
  UserCheck,
  Star,
} from 'lucide-react';
import { apiClient } from '../../src/lib/api-client';
import { useAuth } from '../../src/hooks/useAuth';
import Sidebar from '../../src/components/Sidebar';

interface Customer {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  membership_id: string | null;
  address: string;
  is_active: boolean;
  loyalty_points: number;
  created_at: string;
}

export default function CustomersPage() {
  const { isAuthenticated, isLoading, logout } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
  });

  useEffect(() => {
    if (isAuthenticated) fetchData();
  }, [isAuthenticated]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/customers');
      setCustomers(res.data);
    } catch (err) {
      console.error(err);
      showNotif('error', 'Failed to load customers.');
    } finally {
      setLoading(false);
    }
  };

  const showNotif = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/customers', {
        ...form,
        phone: form.phone || null,
        email: form.email || null,
      });
      showNotif('success', `Customer ${form.name} created successfully.`);
      setShowModal(false);
      setForm({ name: '', phone: '', email: '', address: '' });
      fetchData();
    } catch (err: any) {
      showNotif('error', err.response?.data?.detail || 'Failed to create customer.');
    }
  };

  const filteredCustomers = searchQuery
    ? customers.filter(
        (c) =>
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (c.phone && c.phone.includes(searchQuery)) ||
          (c.membership_id && c.membership_id.includes(searchQuery))
      )
    : customers;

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
            <Users size={20} className="text-sky-400" />
            <h1 className="text-lg font-bold text-white">Customers</h1>
            <span className="text-xs text-slate-500 font-mono bg-slate-900 px-2 py-0.5 rounded">
              {customers.length} total
            </span>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-slate-950 font-bold text-xs transition-all shadow-lg"
          >
            <Plus size={14} />
            Add Customer
          </button>
        </header>

        <div className="px-6 py-3 border-b border-slate-800/50">
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by name, phone, or membership ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 pl-10 pr-4 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none transition-colors"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
              <RefreshCw size={16} className="animate-spin text-sky-400" />
              <span className="text-sm">Loading customers...</span>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="text-center py-20 text-slate-500">
              <UserCheck size={48} className="mx-auto mb-4 text-slate-700" />
              <p className="text-sm font-medium">No customers found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCustomers.map((c) => (
                <div key={c.id} className="rounded-xl glass p-5 border border-slate-800 glass-hover">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-bold text-white text-base">{c.name}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{c.phone || 'No phone'}</p>
                    </div>
                    {c.membership_id && (
                      <span className="px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 text-[10px] font-mono font-bold">
                        {c.membership_id}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1 mb-4">
                    <p className="text-xs text-slate-500">{c.email || 'No email'}</p>
                    <p className="text-xs text-slate-500 truncate">{c.address || 'No address'}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-800/50 flex justify-between items-center">
                    <div className="flex items-center gap-1.5">
                      <Star size={14} className="text-amber-400 fill-amber-400/20" />
                      <span className="text-xs font-bold text-amber-400">{c.loyalty_points} pts</span>
                    </div>
                    <span className="text-[10px] text-slate-500">
                      Joined {new Date(c.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl mx-4">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-white">Add New Customer</h2>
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
                  Full Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none"
                  placeholder="John Doe"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Phone
                  </label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none"
                    placeholder="+1 234..."
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none"
                    placeholder="john@example.com"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Address
                </label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/60 py-2.5 px-3 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none"
                  placeholder="123 Main St..."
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
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-slate-950 font-bold text-xs transition-all shadow-lg"
                >
                  Create Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
