'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingCart,
  Package,
  Wifi,
  WifiOff,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Users,
  DollarSign,
  Activity,
  Clock,
} from 'lucide-react';
import { apiClient } from '../src/lib/api-client';
import { useAuth } from '../src/hooks/useAuth';
import Sidebar from '../src/components/Sidebar';

interface DashboardStats {
  todaySales: number;
  todayTransactions: number;
  totalProducts: number;
  lowStockCount: number;
  totalCustomers: number;
  recentSales: any[];
}

export default function DashboardPage() {
  const { isAuthenticated, isLoading, logout } = useAuth();
  const [isOnline, setIsOnline] = useState(true);
  const [currentTime, setCurrentTime] = useState('');
  const [stats, setStats] = useState<DashboardStats>({
    todaySales: 0,
    todayTransactions: 0,
    totalProducts: 0,
    lowStockCount: 0,
    totalCustomers: 0,
    recentSales: [],
  });
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchDashboardData();
  }, [isAuthenticated]);

  const fetchDashboardData = async () => {
    setDataLoading(true);
    try {
      const [productsRes, lowStockRes, customersRes, salesRes] =
        await Promise.allSettled([
          apiClient.get('/products'),
          apiClient.get('/inventory/low-stock'),
          apiClient.get('/customers'),
          apiClient.get('/sales?status=completed'),
        ]);

      const products =
        productsRes.status === 'fulfilled' ? productsRes.value.data : [];
      const lowStock =
        lowStockRes.status === 'fulfilled' ? lowStockRes.value.data : [];
      const customers =
        customersRes.status === 'fulfilled' ? customersRes.value.data : [];
      const sales =
        salesRes.status === 'fulfilled' ? salesRes.value.data : [];

      // Calculate today's sales
      const today = new Date().toISOString().split('T')[0];
      const todaySalesData = sales.filter(
        (s: any) => s.created_at && s.created_at.startsWith(today)
      );
      const todayTotal = todaySalesData.reduce(
        (sum: number, s: any) => sum + (s.grand_total || 0),
        0
      );

      setStats({
        todaySales: todayTotal,
        todayTransactions: todaySalesData.length,
        totalProducts: products.length,
        lowStockCount: lowStock.length,
        totalCustomers: customers.length,
        recentSales: sales.slice(0, 5),
      });
    } catch (err) {
      console.error('Dashboard data fetch error:', err);
    } finally {
      setDataLoading(false);
    }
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
    <div className="flex h-screen overflow-hidden bg-slate-950">
      <Sidebar onLogout={logout} />

      <main className="flex-1 flex flex-col overflow-y-auto">
        {/* Header */}
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/20 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-400 hidden sm:inline">
              System Time:{' '}
              <strong className="text-slate-200 font-mono">
                {currentTime}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={fetchDashboardData}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-sky-400 hover:bg-sky-500/10 transition-all duration-200 border border-transparent hover:border-sky-500/20"
            >
              <RefreshCw
                size={12}
                className={dataLoading ? 'animate-spin' : ''}
              />
              Refresh
            </button>
            {isOnline ? (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Wifi size={12} />
                Online
              </span>
            ) : (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
                <WifiOff size={12} />
                Offline
              </span>
            )}
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="p-6 space-y-6 max-w-7xl w-full mx-auto">
          {/* Welcome Banner */}
          <div className="relative rounded-2xl overflow-hidden glass p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border border-slate-800 shadow-xl">
            <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl -z-10"></div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-1">
                Store Dashboard
              </h1>
              <p className="text-slate-400 text-sm">
                Real-time overview of your store operations and performance.
              </p>
            </div>
            <Link
              href="/pos"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-slate-950 font-bold transition-all shadow-lg hover:shadow-sky-500/20 text-sm"
            >
              <ShoppingCart size={16} />
              Launch POS Terminal
              <ArrowRight size={16} />
            </Link>
          </div>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl glass p-5 glass-hover border border-slate-800">
              <div className="flex items-center justify-between mb-3 text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Today&apos;s Sales
                </span>
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <TrendingUp size={16} />
                </div>
              </div>
              <p className="text-2xl font-bold font-mono">
                ${stats.todaySales.toFixed(2)}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {stats.todayTransactions} transaction
                {stats.todayTransactions !== 1 ? 's' : ''} today
              </p>
            </div>

            <div className="rounded-xl glass p-5 glass-hover border border-slate-800">
              <div className="flex items-center justify-between mb-3 text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Total Products
                </span>
                <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400">
                  <Package size={16} />
                </div>
              </div>
              <p className="text-2xl font-bold font-mono">
                {stats.totalProducts}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Active catalog items
              </p>
            </div>

            <div className="rounded-xl glass p-5 glass-hover border border-slate-800">
              <div className="flex items-center justify-between mb-3 text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Low Stock Alerts
                </span>
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-500">
                  <AlertTriangle size={16} />
                </div>
              </div>
              <p className="text-2xl font-bold font-mono">
                {stats.lowStockCount}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {stats.lowStockCount > 0
                  ? 'Items need restocking'
                  : 'Inventory in check'}
              </p>
            </div>

            <div className="rounded-xl glass p-5 glass-hover border border-slate-800">
              <div className="flex items-center justify-between mb-3 text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider">
                  Customers
                </span>
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                  <Users size={16} />
                </div>
              </div>
              <p className="text-2xl font-bold font-mono">
                {stats.totalCustomers}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Registered customers
              </p>
            </div>
          </div>

          {/* Recent Sales + Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Recent Sales Table */}
            <div className="lg:col-span-2 rounded-xl glass p-5 border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity size={16} className="text-sky-400" />
                  Recent Completed Sales
                </h2>
                <Link
                  href="/reports"
                  className="text-xs text-sky-400 hover:text-sky-300 font-medium transition"
                >
                  View All →
                </Link>
              </div>
              {stats.recentSales.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">
                  <DollarSign
                    size={32}
                    className="mx-auto mb-2 text-slate-700"
                  />
                  <p>No completed sales yet.</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Go to POS Terminal to make your first sale!
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider">
                        <th className="pb-2 pr-4">Invoice</th>
                        <th className="pb-2 pr-4">Items</th>
                        <th className="pb-2 pr-4 text-right">Total</th>
                        <th className="pb-2 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {stats.recentSales.map((sale: any) => (
                        <tr
                          key={sale.id}
                          className="hover:bg-slate-900/30 transition"
                        >
                          <td className="py-2.5 pr-4 font-mono text-sky-400 font-medium">
                            {sale.invoice_number || '—'}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-300">
                            {sale.items?.length || 0} item
                            {(sale.items?.length || 0) !== 1 ? 's' : ''}
                          </td>
                          <td className="py-2.5 pr-4 text-right font-mono font-semibold text-emerald-400">
                            ${(sale.grand_total || 0).toFixed(2)}
                          </td>
                          <td className="py-2.5 text-right text-slate-500">
                            {sale.created_at
                              ? new Date(sale.created_at).toLocaleDateString()
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="rounded-xl glass p-5 border border-slate-800">
              <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Clock size={16} className="text-indigo-400" />
                Quick Actions
              </h2>
              <div className="space-y-2">
                <Link
                  href="/pos"
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 text-emerald-400 hover:from-emerald-500/20 hover:to-teal-500/20 transition-all duration-200 text-xs font-semibold"
                >
                  <ShoppingCart size={16} />
                  New Sale
                </Link>
                <Link
                  href="/products"
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900/40 border border-slate-800 text-slate-300 hover:bg-slate-800/60 hover:text-slate-100 transition-all duration-200 text-xs font-semibold"
                >
                  <Package size={16} />
                  Manage Products
                </Link>
                <Link
                  href="/customers"
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900/40 border border-slate-800 text-slate-300 hover:bg-slate-800/60 hover:text-slate-100 transition-all duration-200 text-xs font-semibold"
                >
                  <Users size={16} />
                  Add Customer
                </Link>
                <Link
                  href="/reports"
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900/40 border border-slate-800 text-slate-300 hover:bg-slate-800/60 hover:text-slate-100 transition-all duration-200 text-xs font-semibold"
                >
                  <TrendingUp size={16} />
                  View Reports
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
