'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Search, 
  Barcode, 
  Trash2, 
  Plus, 
  Minus, 
  DollarSign, 
  CreditCard, 
  Layers, 
  RefreshCw,
  ShoppingBag,
  UserCheck,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { apiClient } from '../../src/lib/api-client';
import { useAuth } from '../../src/hooks/useAuth';

interface CartItem {
  id: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  barcode: string;
  taxRate: number;
}

export default function POSPage() {
  const { isAuthenticated, isLoading, logout } = useAuth();
  const [barcodeInput, setBarcodeInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  // Fetch products on component mount
  useEffect(() => {
    if (!isAuthenticated) return;
    setLoading(true);
    apiClient.get('/products')
      .then(response => {
        const mapped = response.data.map((p: any) => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          price: p.selling_price,
          barcode: p.barcode || '',
          taxRate: p.tax_rate || 0.0
        }));
        setCatalog(mapped);
      })
      .catch(err => {
        console.error("Error fetching products:", err);
        showNotification('error', 'Failed to load products from database.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isAuthenticated]);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput) return;
    
    const product = catalog.find(p => p.barcode === barcodeInput);
    if (product) {
      addToCart(product);
      setBarcodeInput('');
    } else {
      showNotification('error', `Barcode "${barcodeInput}" not found. Try: 884912017204`);
    }
  };

  const addToCart = (product: any) => {
    setCart(currentCart => {
      const existing = currentCart.find(item => item.id === product.id);
      if (existing) {
        return currentCart.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...currentCart, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, amount: number) => {
    setCart(currentCart => 
      currentCart.map(item => {
        if (item.id === id) {
          const newQty = item.quantity + amount;
          return newQty > 0 ? { ...item, quantity: newQty } : item;
        }
        return item;
      })
    );
  };

  const removeItem = (id: string) => {
    setCart(currentCart => currentCart.filter(item => item.id !== id));
  };

  const clearCart = () => setCart([]);

  const handleCheckout = async (method: string) => {
    if (cart.length === 0) return;
    setCheckoutLoading(true);
    try {
      // 1. Create Sale
      const saleData = {
        customer_id: null,
        items: cart.map(item => ({
          product_id: item.id,
          quantity: item.quantity
        }))
      };
      const saleRes = await apiClient.post('/sales', saleData);
      const saleId = saleRes.data.id;

      // 2. Create Payment
      const paymentData = {
        method: method,
        amount: total,
        reference: `POS-${method.toUpperCase()}`
      };
      await apiClient.post(`/sales/${saleId}/payments`, paymentData);

      // 3. Complete Sale
      const completeRes = await apiClient.post(`/sales/${saleId}/complete`);

      showNotification('success', `Checkout completed! Invoice: ${completeRes.data.invoice_number}`);
      clearCart();
    } catch (err: any) {
      console.error(err);
      showNotification('error', err.response?.data?.detail || 'Checkout transaction failed.');
    } finally {
      setCheckoutLoading(false);
    }
  };

  // Computations
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const tax = cart.reduce((sum, item) => sum + (item.price * item.quantity * item.taxRate), 0);
  const total = subtotal + tax;

  const filteredCatalog = searchQuery
    ? catalog.filter(p => 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.barcode.includes(searchQuery)
      )
    : catalog;

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        <RefreshCw size={24} className="animate-spin text-sky-400" />
      </div>
    );
  }
  if (!isAuthenticated) return null;

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-100 relative">
      {/* POS Top Header */}
      <header className="h-16 border-b border-slate-900 bg-slate-950/80 backdrop-blur-md px-4 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-3">
          <Link href="/" className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition-all duration-300 border border-slate-800">
            <ArrowLeft size={16} />
          </Link>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-indigo-500 text-slate-950 font-black text-sm">
              Ω
            </span>
            <h1 className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
              POS Terminal
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="text-right border-l border-slate-900 pl-4 hidden sm:block">
            <p className="font-semibold text-slate-200">Terminal #01</p>
            <p className="text-slate-500">Cashier: Administrator</p>
          </div>
        </div>
      </header>

      {/* Floating Notifications */}
      {notification && (
        <div className={`absolute top-20 right-4 px-4 py-3 rounded-xl border flex items-center gap-2.5 shadow-2xl animate-in slide-in-from-top duration-300 z-50 ${
          notification.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
            : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
        }`}>
          {notification.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          <span className="text-xs font-semibold">{notification.message}</span>
        </div>
      )}

      {/* POS Main Content Grid */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Column: Cart Grid & Aggregate Panel */}
        <div className="flex-1 flex flex-col p-4 min-w-0">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <ShoppingBag size={16} className="text-sky-400" />
              <h2 className="font-bold text-slate-200 text-sm">Current Order ({cart.length})</h2>
            </div>
            {cart.length > 0 && (
              <button 
                onClick={clearCart}
                className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 transition-colors duration-200 font-semibold"
              >
                <Trash2 size={13} />
                Reset
              </button>
            )}
          </div>

          {/* Cart Table Container */}
          <div className="flex-1 overflow-y-auto rounded-2xl border border-slate-900 bg-slate-950/20 backdrop-blur-md min-h-0 mb-4 shadow-inner">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-600 p-6">
                <Barcode size={48} className="mb-4 text-slate-800 animate-pulse" />
                <p className="text-sm font-medium text-slate-400">Scan items or choose from the catalog</p>
                <p className="text-xs mt-1 text-slate-600">Sample Coke Barcode: 884912017204</p>
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-900 bg-slate-900/10 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="p-3.5 pl-5">Product Details</th>
                    <th className="p-3.5 text-center w-28">Quantity</th>
                    <th className="p-3.5 text-right w-24">Price</th>
                    <th className="p-3.5 text-right w-24">Total</th>
                    <th className="p-3.5 text-center w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900 text-sm">
                  {cart.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-900/20 transition-colors duration-150">
                      <td className="p-3.5 pl-5">
                        <p className="font-semibold text-slate-200">{item.name}</p>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">SKU: {item.sku} | Tax: {(item.taxRate * 100).toFixed(0)}%</p>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center justify-center gap-2">
                          <button 
                            onClick={() => updateQuantity(item.id, -1)}
                            className="h-7 w-7 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-100 transition-all duration-200"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="font-bold font-mono w-6 text-center text-slate-200">{item.quantity}</span>
                          <button 
                            onClick={() => updateQuantity(item.id, 1)}
                            className="h-7 w-7 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-100 transition-all duration-200"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </td>
                      <td className="p-3.5 text-right font-mono text-slate-300">${item.price.toFixed(2)}</td>
                      <td className="p-3.5 text-right font-mono text-sky-400 font-semibold">${(item.price * item.quantity).toFixed(2)}</td>
                      <td className="p-3.5 text-center pr-5">
                        <button 
                          onClick={() => removeItem(item.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 transition-colors duration-200"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pricing Totals Section */}
          <div className="rounded-2xl border border-slate-900 bg-slate-900/10 backdrop-blur-md p-4.5 space-y-3">
            <div className="flex justify-between text-xs font-medium text-slate-500">
              <span>Subtotal</span>
              <span className="font-mono text-slate-300">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs font-medium text-slate-500">
              <span>Taxes</span>
              <span className="font-mono text-slate-300">${tax.toFixed(2)}</span>
            </div>
            <div className="h-px bg-slate-900"></div>
            <div className="flex justify-between text-sm font-bold text-white">
              <span>Order Grand Total</span>
              <span className="font-mono text-base text-sky-400">${total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Lookup Input & Simulators */}
        <div className="w-80 border-l border-slate-900 p-4 flex flex-col justify-between shrink-0 bg-slate-950/40 backdrop-blur-md">
          <div className="space-y-4">
            
            {/* Barcode Scanner Input Simulator */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                Barcode Scan Simulator
              </label>
              <form onSubmit={handleBarcodeSubmit} className="relative">
                <Barcode className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Enter barcode & press Enter..."
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-900 bg-slate-950/60 py-2.5 pl-10 pr-4 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none transition-all duration-300"
                />
              </form>
            </div>

            {/* Keyword Product Search */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                Interactive Catalog Search
              </label>
              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Type product name/SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-slate-900 bg-slate-950/60 py-2.5 pl-10 pr-4 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none transition-all duration-300"
                />
              </div>
            </div>

            {/* Interactive Search / Catalog Results */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                Available Items ({filteredCatalog.length})
              </label>
              {loading ? (
                <div className="flex items-center justify-center py-6 text-slate-500 gap-2">
                  <RefreshCw size={14} className="animate-spin text-sky-400" />
                  <span className="text-xs">Loading items...</span>
                </div>
              ) : (
                <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-900 bg-slate-950/20 p-1.5 space-y-1">
                  {filteredCatalog.map(p => (
                    <button
                      key={p.id}
                      onClick={() => addToCart(p)}
                      className="w-full flex items-center justify-between text-left p-2 rounded-lg hover:bg-slate-900/60 hover:text-slate-100 text-xs text-slate-400 transition duration-150 border border-transparent hover:border-slate-800"
                    >
                      <div className="truncate pr-2">
                        <p className="font-semibold text-slate-200 truncate">{p.name}</p>
                        <p className="text-[9px] text-slate-500 font-mono mt-0.5">{p.sku}</p>
                      </div>
                      <span className="font-mono font-bold text-sky-400 shrink-0">${p.price.toFixed(2)}</span>
                    </button>
                  ))}
                  {filteredCatalog.length === 0 && (
                    <p className="text-center text-[10px] text-slate-600 py-4">No matching products.</p>
                  )}
                </div>
              )}
            </div>

          </div>

          {/* Payment Section */}
          <div className="space-y-2.5 border-t border-slate-900 pt-4">
            <button 
              onClick={() => handleCheckout('cash')}
              disabled={cart.length === 0 || checkoutLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-40 disabled:pointer-events-none text-slate-950 font-bold transition-all duration-300 flex items-center justify-center gap-2 text-xs shadow-lg shadow-emerald-950/20"
            >
              {checkoutLoading ? (
                <RefreshCw size={14} className="animate-spin text-slate-950" />
              ) : (
                <>
                  <DollarSign size={14} />
                  Cash Out (${total.toFixed(2)})
                </>
              )}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => handleCheckout('card')}
                disabled={cart.length === 0 || checkoutLoading}
                className="py-2.5 rounded-xl border border-slate-900 hover:bg-slate-900 disabled:opacity-40 disabled:pointer-events-none text-slate-300 hover:text-slate-100 font-semibold transition-all duration-300 flex items-center justify-center gap-1.5 text-xs"
              >
                <CreditCard size={13} />
                Card
              </button>
              <button 
                onClick={() => handleCheckout('mfs')}
                disabled={cart.length === 0 || checkoutLoading}
                className="py-2.5 rounded-xl border border-slate-900 hover:bg-slate-900 disabled:opacity-40 disabled:pointer-events-none text-slate-300 hover:text-slate-100 font-semibold transition-all duration-300 flex items-center justify-center gap-1.5 text-xs"
              >
                <Layers size={13} />
                MFS Pay
              </button>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
