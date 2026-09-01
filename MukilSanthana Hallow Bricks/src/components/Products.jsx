import React, { useState } from 'react';
import {
  Package,
  ArrowUpRight,
  ArrowDownRight,
  X,
  Search,
  CheckCircle,
  AlertTriangle,
  XCircle,
  FileText
} from 'lucide-react';

export default function Products({ state, updateState, addToast }) {
  const { products, sales, productionHistory } = state;
  const [selectedProduct, setSelectedProduct] = useState(null); // Selected product code
  const [searchQuery, setSearchQuery] = useState('');

  // Currency / formatting helper
  const formatRupee = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  const activeProduct = products.find(p => p.code === selectedProduct);

  // Build unified stock movement ledger for selected product
  const getStockLedger = (productCode) => {
    const ledger = [];

    // 1. Gather from production history
    productionHistory
      .filter(p => p.productCode === productCode)
      .forEach(prod => {
        ledger.push({
          id: prod.id,
          date: prod.date,
          type: 'Production',
          qty: prod.quantity,
          reference: `PROD-${prod.id.replace('PRD-', '')}`,
          notes: prod.notes
        });
      });

    // 2. Gather from sales invoices
    sales
      .filter(s => s.status !== 'Void' && s.status !== 'Cancelled')
      .forEach(invoice => {
        const item = invoice.items.find(i => i.productCode === productCode);
        if (item) {
          ledger.push({
            id: `${invoice.id}-${productCode}`,
            date: invoice.date,
            type: 'Sale',
            qty: item.quantity,
            reference: invoice.id,
            notes: `Sold to ${invoice.customerName}`
          });
        }
      });

    // Sort by date (DD-MM-YYYY format sorting - convert to Date objects first)
    return ledger.sort((a, b) => {
      const aParts = a.date.split('-');
      const bParts = b.date.split('-');
      const aDate = new Date(`${aParts[2]}-${aParts[1]}-${aParts[0]}`);
      const bDate = new Date(`${bParts[2]}-${bParts[1]}-${bParts[0]}`);
      return bDate - aDate; // Descending
    });
  };

  // Status helper - Professional Industrial Badges
  const getStatusBadge = (stock, minStock) => {
    if (stock <= 0) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-3xs font-bold tracking-widest bg-gradient-to-r from-red-600 to-red-700 text-white uppercase shadow-md shadow-red-500/20 border border-red-700">
          <XCircle className="w-3.5 h-3.5" />
          <span>CRITICAL - Out of Stock</span>
        </span>
      );
    }
    if (stock <= minStock) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-3xs font-bold tracking-widest bg-gradient-to-r from-orange-600 to-orange-700 text-white uppercase shadow-md shadow-orange-500/20 border border-orange-700">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>WARNING - Low Stock</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-3xs font-bold tracking-widest bg-gradient-to-r from-emerald-600 to-teal-600 text-white uppercase shadow-md shadow-emerald-500/20 border border-emerald-700">
        <CheckCircle className="w-3.5 h-3.5" />
        <span>OK - In Stock</span>
      </span>
    );
  };

  // Filtered product listing
  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const ledgerItems = activeProduct ? getStockLedger(activeProduct.code) : [];

  // Calculate stats for active product
  const getActiveProductStats = () => {
    if (!activeProduct) return { todayProd: 0, todaySales: 0 };
    const todayStr = new Date().toLocaleDateString('en-GB').replace(/\//g, '-');

    const todayProd = productionHistory
      .filter(p => p.productCode === activeProduct.code && p.date === todayStr)
      .reduce((sum, p) => sum + p.quantity, 0);

    const todaySales = sales
      .filter(s => s.date === todayStr && s.status !== 'Void' && s.status !== 'Cancelled')
      .reduce((sum, s) => {
        const item = s.items.find(i => i.productCode === activeProduct.code);
        return sum + (item ? item.quantity : 0);
      }, 0);

    return { todayProd, todaySales };
  };

  const { todayProd, todaySales } = getActiveProductStats();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Products Catalog</h1>
          <p className="text-sm text-slate-500 mt-1">Manage block pricing, stock volumes, and view individual ledgers.</p>
        </div>
        <div className="relative max-w-xs w-full self-start">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search by name or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-3xs"
          />
        </div>
      </div>

      {/* Product List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {filteredProducts.map(p => {
          const isSelected = selectedProduct === p.code;
          return (
            <div
              key={p.code}
              onClick={() => setSelectedProduct(p.code)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${isSelected
                ? 'bg-indigo-600 border-indigo-700 text-white shadow-lg shadow-indigo-600/10'
                : 'bg-white border-slate-100 hover:border-slate-300 text-slate-800 shadow-sm'
                }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-md ${isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-50 text-slate-500'
                    }`}>
                    {p.code}
                  </span>
                </div>

                <div className="flex items-center gap-2 mt-3.5">
                  <h3 className="text-sm font-bold leading-snug truncate">{p.name}</h3>
                  {!isSelected && p.stock <= p.minStock && (
                    <span className={`shrink-0 text-xl ${p.stock <= 0 ? '🔴' : '🟠'}`} title={p.stock <= 0 ? 'Out of stock' : 'Low stock'} />
                  )}
                </div>

                <div className="mt-4 flex items-baseline justify-between">
                  <span className={`text-2xs ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>Selling Price</span>
                  <span className="text-base font-extrabold">{formatRupee(p.price)} <span className="text-3xs font-normal">/ Piece</span></span>
                </div>
              </div>

              <div className="mt-6 space-y-2">
                <div className={`h-px w-full ${isSelected ? 'bg-indigo-500' : 'bg-slate-50'}`} />
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-2xs font-semibold ${isSelected ? 'text-indigo-200' : 'text-slate-500'}`}>Stock Level</span>
                  <span className={`text-sm font-bold ${isSelected
                    ? 'text-white'
                    : p.stock <= 0
                      ? 'text-slate-600'
                      : p.stock <= p.minStock
                        ? 'text-slate-600'
                        : 'text-emerald-600'
                    }`}>
                    {p.stock.toLocaleString()} pcs
                  </span>
                </div>
              </div>
            </div>
          );
        })}
        {filteredProducts.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white border border-slate-100 rounded-2xl text-xs italic">
            No products found matching your search.
          </div>
        )}
      </div>

      {/* Details & Transaction Ledger view */}
      {selectedProduct && activeProduct ? (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden transition-all duration-300">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
            <div>
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <span>{activeProduct.name} Details</span>
                <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md">
                  {activeProduct.code}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Summary of product flows, casting additions, and customer shipments.</p>
            </div>

            <button
              onClick={() => setSelectedProduct(null)}
              className="p-2 text-slate-400 hover:text-slate-600 bg-white border border-slate-200 rounded-xl self-start sm:self-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left Metrics column */}
            <div className="lg:col-span-1 space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Metrics Overview</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="text-2xs text-slate-400 font-semibold block">Today's Production</span>
                  <span className="text-base font-extrabold text-slate-700 mt-1 block">
                    {todayProd.toLocaleString()} pcs
                  </span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="text-2xs text-slate-400 font-semibold block">Today's Sales</span>
                  <span className="text-base font-extrabold text-slate-700 mt-1 block">
                    {todaySales.toLocaleString()} pcs
                  </span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="text-2xs text-slate-400 font-semibold block">Minimum Safety Stock</span>
                  <span className="text-base font-extrabold text-slate-700 mt-1 block">
                    {activeProduct.minStock.toLocaleString()} pcs
                  </span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="text-2xs text-slate-400 font-semibold block">Pricing Tier</span>
                  <span className="text-base font-extrabold text-slate-700 mt-1 block">
                    {formatRupee(activeProduct.price)} / Piece
                  </span>
                </div>
              </div>
            </div>

            {/* Ledger Timeline table */}
            <div className="lg:col-span-3 space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-3.5 h-3.5" />
                <span>Stock Transaction Ledger</span>
              </h3>

              <div className="overflow-x-auto border border-slate-50 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-100">
                      <th className="p-3">Date</th>
                      <th className="p-3">Transaction</th>
                      <th className="p-3">Quantity</th>
                      <th className="p-3">Reference No</th>
                      <th className="p-3">Details / Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {ledgerItems.map(item => {
                      const isProd = item.type === 'Production';
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-3 text-slate-500 font-medium">{item.date}</td>
                          <td className="p-3">
                            <span className={`inline-flex items-center gap-1 font-bold ${isProd ? 'text-emerald-600' : 'text-rose-600'
                              }`}>
                              {isProd ? (
                                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{item.type}</span>
                            </span>
                          </td>
                          <td className={`p-3 font-bold ${isProd ? 'text-emerald-600' : 'text-rose-600'
                            }`}>
                            {isProd ? '+' : '-'}{item.qty.toLocaleString()} Pcs
                          </td>
                          <td className="p-3 text-slate-400 font-mono font-medium">{item.reference}</td>
                          <td className="p-3 text-slate-600 font-medium italic">{item.notes}</td>
                        </tr>
                      );
                    })}
                    {ledgerItems.length === 0 && (
                      <tr>
                        <td colSpan="5" className="p-8 text-center text-slate-400 italic">
                          No production or sales history found for this product yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center">
          <Package className="w-8 h-8 text-slate-300 mb-2" />
          <span>Click on any product card above to inspect detailed transaction ledgers, shipping quantities, and daily casting logs.</span>
        </div>
      )}
    </div>
  );
}
