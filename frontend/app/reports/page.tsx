'use client';

import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  RefreshCw,
  DollarSign,
  TrendingUp,
  Package,
  Activity,
  Calendar,
} from 'lucide-react';
import { apiClient } from '../../src/lib/api-client';
import { useAuth } from '../../src/hooks/useAuth';
import Sidebar from '../../src/components/Sidebar';

export default function ReportsPage() {
  const { isAuthenticated, isLoading, logout } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dailySales, setDailySales] = useState<any>(null);
  const [paymentSummary, setPaymentSummary] = useState<any[]>([]);
  const [productPerformance, setProductPerformance] = useState<any[]>([]);
  
  useEffect(() => {
    if (isAuthenticated) fetchData();
  }, [isAuthenticated]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [salesRes, paymentsRes, productsRes] = await Promise.allSettled([
        apiClient.get('/reports/sales/daily'),
        apiClient.get('/reports/payments/summary'),
        apiClient.get('/reports/products/performance'),
      ]);

      if (salesRes.status === 'fulfilled') setDailySales(salesRes.value.data);
      if (paymentsRes.status === 'fulfilled') setPaymentSummary(paymentsRes.value.data);
      if (productsRes.status === 'fulfilled') setProductPerformance(productsRes.value.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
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
    <div className="flex h-screen overflow-hidden bg-slate-950 relative">
      <Sidebar onLogout={logout} />

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b border-slate-800/80 bg-slate-900/20 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <BarChart3 size={20} className="text-sky-400" />
            <h1 className="text-lg font-bold text-white">Analytics & Reports</h1>
          </div>
          <button
            onClick={fetchData}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-sky-400 hover:bg-sky-500/10 transition-all duration-200 border border-transparent hover:border-sky-500/20"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            Refresh Data
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-20 text-slate-500 gap-2">
              <RefreshCw size={16} className="animate-spin text-sky-400" />
              <span className="text-sm">Compiling reports...</span>
            </div>
          ) : (
            <>
              {/* Daily Sales Overview */}
              <div>
                <h2 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
                  <Calendar size={16} className="text-sky-400" />
                  Today's Overview ({dailySales?.date || new Date().toISOString().split('T')[0]})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-xl glass p-5 border border-slate-800">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Total Revenue
                    </p>
                    <p className="text-2xl font-bold font-mono text-emerald-400">
                      ${dailySales?.total_sales?.toFixed(2) || '0.00'}
                    </p>
                  </div>
                  <div className="rounded-xl glass p-5 border border-slate-800">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Transactions
                    </p>
                    <p className="text-2xl font-bold font-mono text-white">
                      {dailySales?.total_transactions || 0}
                    </p>
                  </div>
                  <div className="rounded-xl glass p-5 border border-slate-800">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Items Sold
                    </p>
                    <p className="text-2xl font-bold font-mono text-sky-400">
                      {dailySales?.total_items_sold || 0}
                    </p>
                  </div>
                  <div className="rounded-xl glass p-5 border border-slate-800">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Total Tax Collected
                    </p>
                    <p className="text-2xl font-bold font-mono text-amber-400">
                      ${dailySales?.total_tax?.toFixed(2) || '0.00'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Payment Methods */}
                <div className="rounded-xl glass p-5 border border-slate-800">
                  <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                    <DollarSign size={16} className="text-emerald-400" />
                    Payment Summary
                  </h2>
                  {paymentSummary.length === 0 ? (
                    <p className="text-xs text-slate-500">No payment data available.</p>
                  ) : (
                    <div className="space-y-3">
                      {paymentSummary.map((p, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-slate-900/40 border border-slate-800/50">
                          <div className="flex items-center gap-3">
                            <span className="px-2.5 py-1 rounded-md bg-slate-800 text-xs font-bold uppercase text-slate-300">
                              {p.method}
                            </span>
                            <span className="text-xs text-slate-500">{p.transaction_count} txns</span>
                          </div>
                          <span className="font-mono font-bold text-emerald-400">
                            ${p.total_amount.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Top Products */}
                <div className="rounded-xl glass p-5 border border-slate-800">
                  <h2 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                    <TrendingUp size={16} className="text-sky-400" />
                    Top Performing Products
                  </h2>
                  {productPerformance.length === 0 ? (
                    <p className="text-xs text-slate-500">No sales data available.</p>
                  ) : (
                    <div className="space-y-3">
                      {productPerformance.slice(0, 5).map((p, i) => (
                        <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-slate-900/40 border border-slate-800/50">
                          <div>
                            <p className="text-sm font-semibold text-slate-200">{p.product_name}</p>
                            <p className="text-xs text-slate-500">Sold: {p.total_quantity_sold}</p>
                          </div>
                          <span className="font-mono font-bold text-sky-400">
                            ${p.total_revenue.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
