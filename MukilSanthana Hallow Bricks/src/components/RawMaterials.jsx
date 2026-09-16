import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Calendar,
  ArrowDownRight,
  ArrowUpRight,
  X,
  Search,
  Filter,
  AlertTriangle,
  Trash2
} from 'lucide-react';

export default function RawMaterials({ state, updateState, addToast, clearPurchaseLogs }) {
  const { rawMaterials, rawMaterialHistory } = state;
  const [selectedMaterial, setSelectedMaterial] = useState(null); // Selected material code
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [dateFilter, setDateFilter] = useState('All'); // 'Today' | 'This Week' | 'This Month' | 'This Year' | 'All' | 'Custom'

  // Custom date ranges
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Form states
  const [purchaseQty, setPurchaseQty] = useState('');
  const [purchaseRef, setPurchaseRef] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [purchaseRate, setPurchaseRate] = useState('');

  // Currency / formatting helper
  const formatRupee = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  const activeMaterial = rawMaterials.find(rm => rm.code === selectedMaterial);

  const handleClearPurchaseLogs = async () => {
    if (!window.confirm('Clear all raw-material purchase logs? Purchase records and their stock entries will be removed.')) {
      return;
    }
    await clearPurchaseLogs();
    setSelectedMaterial(null);
  };

  // Helper to handle date filtering
  const filterTransactions = (history) => {
    return history.filter(item => {
      if (selectedMaterial && item.materialCode !== selectedMaterial) return false;

      const itemDateParts = item.date.split('-'); // DD-MM-YYYY
      const itemDate = new Date(`${itemDateParts[2]}-${itemDateParts[1]}-${itemDateParts[0]}`);

      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

      if (dateFilter === 'Today') {
        return itemDate.getTime() === todayStart.getTime();
      } else if (dateFilter === 'This Week') {
        const diff = today.getDate() - today.getDay() + (today.getDay() === 0 ? -6 : 1);
        const mon = new Date(today.setDate(diff));
        mon.setHours(0, 0, 0, 0);
        return itemDate >= mon;
      } else if (dateFilter === 'This Month') {
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        return itemDate >= startOfMonth;
      } else if (dateFilter === 'This Year') {
        const startOfYear = new Date(today.getFullYear(), 0, 1);
        return itemDate >= startOfYear;
      } else if (dateFilter === 'Custom') {
        if (!startDate || !endDate) return true;
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        return itemDate >= start && itemDate <= end;
      }
      return true;
    });
  };

  // Add purchase action
  const handleAddPurchase = (e) => {
    e.preventDefault();
    if (!purchaseQty || isNaN(purchaseQty) || Number(purchaseQty) <= 0) {
      addToast('Please enter a valid quantity.', 'error');
      return;
    }
    if (!purchaseRate || isNaN(purchaseRate) || Number(purchaseRate) < 0) {
      addToast('Please enter a valid purchase rate.', 'error');
      return;
    }

    const qty = Number(purchaseQty);
    const materialToUpdate = rawMaterials.find(rm => rm.code === selectedMaterial);

    if (!materialToUpdate) return;

    // Format input date from YYYY-MM-DD to DD-MM-YYYY
    const [y, m, d] = purchaseDate.split('-');
    const formattedDate = `${d}-${m}-${y}`;

    // 1. Update material stock
    const updatedMaterials = rawMaterials.map(rm => {
      if (rm.code === selectedMaterial) {
        return {
          ...rm,
          stock: rm.stock + qty,
          usedYear: rm.usedYear // Keep usage statistics as is
        };
      }
      return rm;
    });

    // 2. Add history record
    const newTransaction = {
      id: `TR-${Math.floor(1000 + Math.random() * 9000)}`,
      date: formattedDate,
      materialCode: selectedMaterial,
      materialName: materialToUpdate.name,
      type: 'Purchase',
      qty: qty,
      rate: Number(purchaseRate),
      unit: materialToUpdate.unit,
      reference: purchaseRef || `PUR-${Math.floor(10000 + Math.random() * 90000)}`
    };

    updateState({
      rawMaterials: updatedMaterials,
      rawMaterialHistory: [newTransaction, ...rawMaterialHistory]
    });

    setPurchaseQty('');
    setPurchaseRef('');
    setPurchaseRate('');
    setShowPurchaseModal(false);
    addToast('Raw material stock updated successfully!', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Raw Materials</h1>
          <p className="text-sm text-slate-500 mt-1">Monitor, adjust, and log procurement of stone chips, dust, and cement.</p>
        </div>
        <button
          type="button"
          onClick={handleClearPurchaseLogs}
          className="px-3 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl flex items-center gap-2"
        >
          <Trash2 className="w-4 h-4" />
          <span>Clear Purchase Log</span>
        </button>
      </div>

      {/* Main Material Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {rawMaterials.map(rm => {
          const isSelected = selectedMaterial === rm.code;
          return (
            <div
              key={rm.code}
              onClick={() => setSelectedMaterial(rm.code)}
              className={`p-6 rounded-2xl border transition-all cursor-pointer ${isSelected
                ? 'bg-indigo-600 border-indigo-700 text-white shadow-lg shadow-indigo-600/10'
                : 'bg-white border-slate-100 hover:border-slate-300 text-slate-800 shadow-sm'
                }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-50 text-slate-500'
                  }`}>
                  {rm.unit}
                </span>
                <Layers className={`w-5 h-5 ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`} />
              </div>
              <h3 className="text-lg font-bold mt-4 truncate">{rm.name}</h3>

              <div className="mt-6 space-y-3">
                <div className="flex items-end justify-between">
                  <span className={`text-xs ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>Available Stock</span>
                  <span className="text-2xl font-black">
                    {rm.stock.toLocaleString()} <span className="text-xs font-semibold">{rm.unit}</span>
                  </span>
                </div>

                <div className={`h-px w-full ${isSelected ? 'bg-indigo-500' : 'bg-slate-50'}`} />

                {/* Substats */}
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className={isSelected ? 'text-indigo-200' : 'text-slate-400'}>Used Today</span>
                    <p className="font-bold mt-0.5">{rm.usedToday} {rm.unit}</p>
                  </div>
                  <div>
                    <span className={isSelected ? 'text-indigo-200' : 'text-slate-400'}>Used This Month</span>
                    <p className="font-bold mt-0.5">{rm.usedMonth} {rm.unit}</p>
                  </div>
                </div>
              </div>

              {rm.stock <= rm.minStock && (
                <div className={`mt-4 p-2 rounded-lg text-2xs font-semibold flex items-center gap-2 ${isSelected
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-amber-50 text-amber-700'
                  }`}>
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Low stock: {rm.stock} of {rm.minStock} {rm.unit}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Material Details Section */}
      {selectedMaterial ? (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden transition-all duration-300">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
            <div>
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <span>{activeMaterial?.name}</span>
                <span className="text-xs font-medium px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md">
                  {activeMaterial?.unit}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Comprehensive transaction logs and usage tracking.</p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowPurchaseModal(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm hover:shadow flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Log Purchase</span>
              </button>
              <button
                onClick={() => setSelectedMaterial(null)}
                className="p-2 text-slate-400 hover:text-slate-600 bg-white border border-slate-200 rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Historical usage quick breakdown */}
            <div className="lg:col-span-1 space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Usage Summary</h3>
              <div className="grid grid-cols-1 gap-3">
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="text-2xs text-slate-400 font-semibold block">Today's Consumption</span>
                  <span className="text-base font-extrabold text-slate-700 mt-1 block">
                    {activeMaterial?.usedToday} {activeMaterial?.unit}
                  </span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="text-2xs text-slate-400 font-semibold block">This Week's Consumption</span>
                  <span className="text-base font-extrabold text-slate-700 mt-1 block">
                    {activeMaterial?.usedWeek} {activeMaterial?.unit}
                  </span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="text-2xs text-slate-400 font-semibold block">This Month's Consumption</span>
                  <span className="text-base font-extrabold text-slate-700 mt-1 block">
                    {activeMaterial?.usedMonth} {activeMaterial?.unit}
                  </span>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="text-2xs text-slate-400 font-semibold block">This Year's Consumption</span>
                  <span className="text-base font-extrabold text-slate-700 mt-1 block">
                    {activeMaterial?.usedYear} {activeMaterial?.unit}
                  </span>
                </div>
              </div>
            </div>

            {/* Transactions Log Table */}
            <div className="lg:col-span-3 space-y-4">
              {/* Date Filters */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5" />
                  <span>Stock History Logs</span>
                </h3>

                <div className="flex flex-wrap items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
                  {['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'].map(f => (
                    <button
                      key={f}
                      onClick={() => setDateFilter(f)}
                      className={`px-2.5 py-1.5 rounded-lg text-2xs font-semibold transition-all ${dateFilter === f
                        ? 'bg-white text-indigo-600 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                        }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Date Input fields */}
              {dateFilter === 'Custom' && (
                <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs">
                  <span className="font-semibold text-slate-500">From:</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg p-1.5 px-2 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <span className="font-semibold text-slate-500">To:</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="bg-white border border-slate-200 rounded-lg p-1.5 px-2 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              )}

              {/* Transaction list */}
              <div className="overflow-x-auto border border-slate-50 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-100">
                      <th className="p-3">Date</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Quantity</th>
                      <th className="p-3">Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filterTransactions(rawMaterialHistory).map(trans => {
                      const isPurchase = trans.type === 'Purchase';
                      return (
                        <tr key={trans.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-3 text-slate-500 font-medium">{trans.date}</td>
                          <td className="p-3">
                            <span className={`inline-flex items-center gap-1 font-bold ${isPurchase ? 'text-emerald-600' : 'text-slate-500'
                              }`}>
                              {isPurchase ? (
                                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <ArrowDownRight className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{trans.type}</span>
                            </span>
                          </td>
                          <td className={`p-3 font-bold ${isPurchase ? 'text-emerald-600' : 'text-rose-600'
                            }`}>
                            {isPurchase ? '+' : '-'}{trans.qty.toLocaleString()} {trans.unit}
                          </td>
                          <td className="p-3 text-slate-400 font-mono font-medium">{trans.reference}</td>
                        </tr>
                      );
                    })}
                    {filterTransactions(rawMaterialHistory).length === 0 && (
                      <tr>
                        <td colSpan="4" className="p-8 text-center text-slate-400 italic">
                          No transactions found for the selected period.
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
          <Layers className="w-8 h-8 text-slate-300 mb-2" />
          <span>Click on any raw material card above to inspect detailed stock history, logs, and purchase entry sheets.</span>
        </div>
      )}

      {/* Log Purchase Modal */}
      {showPurchaseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-slate-800 text-sm">Purchase Entry: {activeMaterial?.name}</h3>
              <button
                onClick={() => setShowPurchaseModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddPurchase} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Purchase Rate (per {activeMaterial?.unit})
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  placeholder="e.g. 1200"
                  value={purchaseRate}
                  onChange={(e) => setPurchaseRate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Purchase Date
                </label>
                <input
                  type="date"
                  required
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Quantity ({activeMaterial?.unit})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  placeholder={`e.g. 50`}
                  value={purchaseQty}
                  onChange={(e) => setPurchaseQty(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Reference / Invoice Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. PUR-0012"
                  value={purchaseRef}
                  onChange={(e) => setPurchaseRef(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowPurchaseModal(false)}
                  className="px-4 py-2.5 border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm hover:shadow"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
