import React, { useState } from 'react';
import {
  Package,
  Plus,
  Calendar,
  Layers,
  TrendingUp,
  History,
  Filter,
  BookOpen,
  ArrowRight,
  AlertTriangle
} from 'lucide-react';
import { CustomChart } from './CustomChart';

export default function Production({ state, updateState, addToast }) {
  const { products, rawMaterials, productionHistory, rawMaterialHistory, recipeLines = [], recipes = [] } = state;

  const [activeSubTab, setActiveSubTab] = useState('dashboard'); // 'dashboard' | 'log' | 'history'
  const [filterProduct, setFilterProduct] = useState('All');
  const [filterPeriod, setFilterPeriod] = useState('All');

  // Form states
  const [prodDate, setProdDate] = useState(() => {
    const currentDate = new Date();
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const day = String(currentDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  const [prodProductCode, setProdProductCode] = useState('');
  const [prodQty, setProdQty] = useState('');
  const [calculationMode, setCalculationMode] = useState('TARGET_BLOCKS');
  const [prodNotes, setProdNotes] = useState('');

  const parseProductionDate = (value) => {
    const [day, month, year] = String(value || '').split('-').map(Number);
    return day && month && year ? new Date(year, month - 1, day) : null;
  };

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const weekStart = new Date(todayStart);
  const dayOfWeek = weekStart.getDay();
  weekStart.setDate(weekStart.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const yearStart = new Date(today.getFullYear(), 0, 1);
  const productionTotalSince = (startDate) => productionHistory
    .filter(entry => {
      const entryDate = parseProductionDate(entry.date);
      return entryDate && entryDate >= startDate;
    })
    .reduce((sum, entry) => sum + Number(entry.quantity || 0), 0);

  // 1. CALCULATE RECIPE REQUIREMENT PREVIEW
  const selectedProduct = products.find(product => product.code === prodProductCode);
  const selectedMasterRecipe = recipes.find(recipe => recipe.productCode === prodProductCode);
  const solidBlockCodes = ['SB-4', 'SB-6', 'SB-8'];
  const requiresRecipeForThisProduct = (product) => {
    if (!product) return false;
    const category = String(product.category || '').trim();
    if (solidBlockCodes.includes(product.code) || category === 'SOLID BLOCKS') return true;
    return false;
  };
  const producibleProducts = products.filter(product => {
    return requiresRecipeForThisProduct(product)
      ? recipes.some(recipe => recipe.productCode === product.code && recipe.active)
      : true;
  });
  const selectedRecipe = recipeLines.filter(line => line.productCode === prodProductCode)
    .reduce((recipe, line) => ({ ...recipe, [line.materialCode]: line.quantityPerUnit }), null);
  const requiresRecipeBasedProduction = requiresRecipeForThisProduct(selectedProduct) || !!selectedMasterRecipe || !!selectedRecipe;
  const inputQuantity = Number(prodQty) || 0;
  const quantityNum = calculationMode === 'CEMENT_PACKS' && selectedMasterRecipe
    ? inputQuantity * Number(selectedMasterRecipe?.blocksPerCementPack || 0)
    : inputQuantity;
  const requiredPacks = calculationMode === 'CEMENT_PACKS' && selectedMasterRecipe
    ? inputQuantity
    : selectedMasterRecipe ? quantityNum / Number(selectedMasterRecipe.blocksPerCementPack) : 0;
  const recipeRequirements = selectedRecipe
    ? Object.entries(selectedRecipe).map(([materialCode, quantityPerUnit]) => {
      const material = rawMaterials.find(item => item.code === materialCode);
      const required = quantityPerUnit * quantityNum;
      return { materialCode, material, required, hasEnough: (material?.stock || 0) >= required };
    })
    : [];
  const hasEnoughStock = selectedRecipe ? recipeRequirements.every(item => item.hasEnough) : true;

  // 2. TIMELINE FILTERING
  const filteredHistory = productionHistory.filter(item => {
    const matchProduct = filterProduct === 'All' || item.productCode === filterProduct;

    if (!matchProduct) return false;

    const itemDate = parseProductionDate(item.date);
    if (!itemDate) return false;
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    if (filterPeriod === 'Today') {
      return itemDate.getTime() === todayStart.getTime();
    } else if (filterPeriod === 'Week') {
      const weekStartDate = new Date(todayStart);
      const dayOfWeek = weekStartDate.getDay();
      weekStartDate.setDate(weekStartDate.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      return itemDate >= weekStartDate;
    } else if (filterPeriod === 'Month') {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      return itemDate >= startOfMonth;
    } else if (filterPeriod === 'Year') {
      const startOfYear = new Date(today.getFullYear(), 0, 1);
      return itemDate >= startOfYear;
    }
    return true;
  });

  // 3. STATS CALCULATION
  const todayStr = today.toLocaleDateString('en-GB').replace(/\//g, '-');

  // Today's Prod quantity
  const todayProdQty = productionTotalSince(todayStart);

  const weeklyProdQty = productionTotalSince(weekStart);
  const monthlyProdQty = productionTotalSince(monthStart);
  const yearlyProdQty = productionTotalSince(yearStart);

  // 4. CHART DATA (Grouped by product)
  const getProductDistribution = () => {
    return products.map(p => {
      const totalProduced = productionHistory
        .filter(ph => ph.productCode === p.code)
        .reduce((sum, ph) => sum + ph.quantity, 0);

      return {
        label: p.name.replace(' Solid Block', '').replace(' Well Ring', ''),
        value: totalProduced,
        color: '#15566D'
      };
    });
  };

  // 5. SAVE PRODUCTION ACTION
  const handleSaveProduction = async (e) => {
    e.preventDefault();

    if (!prodProductCode) {
      addToast('Please select a product.', 'error');
      return;
    }
    if (!prodQty || isNaN(prodQty) || Number(prodQty) <= 0) {
      addToast('Please enter a valid quantity.', 'error');
      return;
    }

    const qty = Math.round(quantityNum);
    const recipe = selectedRecipe;
    const product = products.find(p => p.code === prodProductCode);
    if (!product) return;

    // Consumption amounts
    // Recipe-based products require material validation; other products can be recorded without recipe consumption.
    if (recipe && !hasEnoughStock) {
      addToast('Insufficient raw-material stock for this production quantity.', 'error');
      return;
    }

    // Convert date YYYY-MM-DD -> DD-MM-YYYY
    const [y, m, d] = prodDate.split('-');
    const formattedDate = `${d}-${m}-${y}`;

    // Ref label for transactions
    const prodRef = `PROD-${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Update Product Stock
    const updatedProducts = products.map(p => {
      if (p.code === prodProductCode) {
        return { ...p, stock: p.stock + qty };
      }
      return p;
    });

    // 2. Consume Raw Materials Stock
    const updatedRawMaterials = rawMaterials.map(rm => {
      let usedVal = 0;
      if (recipe?.[rm.code]) usedVal = recipe[rm.code] * qty;

      return {
        ...rm,
        stock: Math.max(0, rm.stock - usedVal),
        usedToday: rm.usedToday + (formattedDate === todayStr ? usedVal : 0),
        usedMonth: rm.usedMonth + usedVal,
        usedYear: rm.usedYear + usedVal
      };
    });

    // 3. Add Raw Material History Log entries
    const consumptionLogs = recipe ? Object.entries(recipe).map(([materialCode, quantityPerUnit]) => {
      const material = rawMaterials.find(item => item.code === materialCode);
      return {
        id: `TR-${Math.floor(10000 + Math.random() * 90000)}`,
        date: formattedDate,
        materialCode,
        materialName: material?.name || materialCode,
        type: 'Production Usage',
        qty: quantityPerUnit * qty,
        unit: material?.unit || 'Units',
        reference: prodRef
      };
    }) : [];

    // 4. Add Production Entry
    const newProduction = {
      id: prodRef,
      date: formattedDate,
      productCode: prodProductCode,
      productName: product.name,
      quantity: qty,
      notes: prodNotes || 'Daily production batch',
      calculationMode,
      cementPacks: requiredPacks
    };

    const saved = await updateState({
      products: updatedProducts,
      rawMaterials: updatedRawMaterials,
      productionHistory: [newProduction, ...productionHistory],
      rawMaterialHistory: [...consumptionLogs, ...rawMaterialHistory]
    });

    if (!saved) return;

    // Reset Form
    setProdQty('');
    setProdNotes('');
    setProdProductCode('');

    addToast('Production logged! Stocks and raw materials recalculated.', 'success');
    setActiveSubTab('dashboard');
  };

  return (
    <div className="min-h-full space-y-6 rounded-2xl bg-[#F3FAFC] p-1 sm:p-2">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Production Control</h1>
          <p className="text-sm text-slate-500 mt-1">Record manufactured casting volumes, view recipe structures, and track history logs.</p>
        </div>

        {/* Sub-nav Buttons */}
        <div className="flex bg-[#EAF6FA] p-1 rounded-xl border border-slate-200 self-start sm:self-center">
          <button
            onClick={() => setActiveSubTab('dashboard')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSubTab === 'dashboard'
              ? 'bg-white text-[#15566D] shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
              }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveSubTab('log')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSubTab === 'log'
              ? 'bg-white text-[#15566D] shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
              }`}
          >
            Add Production
          </button>
          <button
            onClick={() => setActiveSubTab('history')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSubTab === 'history'
              ? 'bg-white text-[#15566D] shadow-sm'
              : 'text-slate-500 hover:text-slate-700'
              }`}
          >
            Casting Logs
          </button>
        </div>
      </div>

      {/* 1. PRODUCTION DASHBOARD */}
      {activeSubTab === 'dashboard' && (
        <div className="min-h-full space-y-6 rounded-2xl bg-[#F3FAFC] p-1 sm:p-2">
          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="relative overflow-hidden bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="absolute left-0 top-0 h-full w-1 bg-[#15566D]" />
              <span className="text-2xs font-semibold text-slate-400 uppercase tracking-wider block pl-1">Today's Production</span>
              <span className="text-xl font-extrabold text-[#15566D] mt-2 block pl-1">
                {todayProdQty.toLocaleString()} <span className="text-xs font-semibold text-slate-400">Units</span>
              </span>
            </div>
            <div className="relative overflow-hidden bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="absolute left-0 top-0 h-full w-1 bg-[#15566D]" />
              <span className="text-2xs font-semibold text-slate-400 uppercase tracking-wider block pl-1">This Week's Production</span>
              <span className="text-xl font-extrabold text-[#15566D] mt-2 block pl-1">
                {weeklyProdQty.toLocaleString()} <span className="text-xs font-semibold text-slate-400">Units</span>
              </span>
            </div>
            <div className="relative overflow-hidden bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="absolute left-0 top-0 h-full w-1 bg-[#15566D]" />
              <span className="text-2xs font-semibold text-slate-400 uppercase tracking-wider block pl-1">This Month's Production</span>
              <span className="text-xl font-extrabold text-[#15566D] mt-2 block pl-1">
                {monthlyProdQty.toLocaleString()} <span className="text-xs font-semibold text-slate-400">Units</span>
              </span>
            </div>
            <div className="relative overflow-hidden bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="absolute left-0 top-0 h-full w-1 bg-[#15566D]" />
              <span className="text-2xs font-semibold text-slate-400 uppercase tracking-wider block pl-1">This Year's Production</span>
              <span className="text-xl font-extrabold text-[#15566D] mt-2 block pl-1">
                {yearlyProdQty.toLocaleString()} <span className="text-xs font-semibold text-slate-400">Units</span>
              </span>
            </div>
            <div className="relative overflow-hidden bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="absolute left-0 top-0 h-full w-1 bg-[#15566D]" />
              <span className="text-2xs font-semibold text-slate-400 uppercase tracking-wider block pl-1">Target Capacity Utilized</span>
              <span className="text-xl font-extrabold text-[#15566D] mt-2 block pl-1">
                {((todayProdQty / 3000) * 100).toFixed(0)}%
              </span>
            </div>
            <div className="relative overflow-hidden bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="absolute left-0 top-0 h-full w-1 bg-[#15566D]" />
              <span className="text-2xs font-semibold text-slate-400 uppercase tracking-wider block pl-1">Recipes Monitored</span>
              <span className="text-xl font-extrabold text-[#15566D] mt-2 block pl-1">{new Set(recipeLines.map(line => line.productCode)).size} Active</span>
            </div>
          </div>

          {/* Graphical Split */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
            <h2 className="text-base font-bold text-slate-800 mb-4">Production Distribution by Product</h2>
            <CustomChart type="bar" data={getProductDistribution()} height={220} />
          </div>
        </div>
      )}

      {/* 2. RECORD PRODUCTION ENTRY FORM */}
      {activeSubTab === 'log' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Entry Form */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow space-y-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 pb-2 border-b border-slate-200">
              <Layers className="w-5 h-5 text-[#15566D]" />
              <span>Log New Daily Manufacturing Batch</span>
            </h3>

            <form onSubmit={handleSaveProduction} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Production Date
                  </label>
                  <input
                    type="date"
                    required
                    value={prodDate}
                    onChange={(e) => setProdDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#15566D]/10 focus:border-[#15566D] font-medium"
                  />
                </div>

                <div>
                  <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Select Product
                  </label>
                  <select
                    required
                    value={prodProductCode}
                    onChange={(e) => setProdProductCode(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#15566D]/10 focus:border-[#15566D] font-semibold"
                  >
                    <option value="">-- Choose Product --</option>
                    {producibleProducts.map(p => (
                      <option key={p.code} value={p.code}>
                        {p.name} ({p.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Calculation Mode
                </label>
                <select value={calculationMode} onChange={(e) => setCalculationMode(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 font-semibold">
                  <option value="TARGET_BLOCKS">Target Blocks</option>
                  <option value="CEMENT_PACKS">Cement Packs</option>
                </select>
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  {calculationMode === 'CEMENT_PACKS' ? 'Cement Packs' : 'Target Blocks'}
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder={calculationMode === 'CEMENT_PACKS' ? 'e.g. 15' : 'e.g. 2000'}
                  value={prodQty}
                  onChange={(e) => setProdQty(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#15566D]/10 focus:border-[#15566D] font-bold"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Production Notes / Shift Details
                </label>
                <textarea
                  placeholder="e.g. Shift-A production. Cement batch: ACC Premium."
                  value={prodNotes}
                  onChange={(e) => setProdNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#15566D]/10 focus:border-[#15566D] h-24"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3.5 bg-[#15566D] hover:bg-[#0F4558] text-white font-extrabold text-xs rounded-xl shadow-md shadow-[#15566D]/20 transition-all uppercase tracking-wider"
                >
                  Save Production Batch
                </button>
              </div>
            </form>
          </div>

          {/* Recipe & Material Preview */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow space-y-4">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 pb-2 border-b border-slate-200">
              <BookOpen className="w-5 h-5 text-[#15566D]" />
              <span>Estimated Recipe Consumption</span>
            </h3>

            {prodProductCode && requiresRecipeBasedProduction && selectedRecipe ? (
              <div className="space-y-4">
                <p className="text-2xs text-slate-400 leading-normal">
                  Casting <span className="font-bold text-slate-600">{quantityNum.toLocaleString()} units</span> requires <span className="font-bold text-slate-600">{requiredPacks.toFixed(4)} cement packs</span>:
                </p>

                <div className="space-y-3">
                  {recipeRequirements.map((requirement, index) => (
                    <React.Fragment key={requirement.materialCode}>
                      {index > 0 && <div className="h-px bg-slate-100 w-full" />}
                      <div className="flex items-center justify-between gap-4 text-xs">
                        <div>
                          <h4 className="font-bold text-slate-700">{requirement.material?.name || requirement.materialCode}</h4>
                          <span className="text-[10px] text-slate-400">Available: {requirement.material?.stock || 0} {requirement.material?.unit || 'Units'}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-extrabold block text-slate-800">{requirement.required.toFixed(4)} {requirement.material?.unit || 'Units'}</span>
                          <span className={`text-[10px] font-extrabold ${requirement.hasEnough ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {requirement.hasEnough ? 'In Stock' : 'Insufficient'}
                          </span>
                        </div>
                      </div>
                    </React.Fragment>
                  ))}
                </div>

                {!hasEnoughStock && quantityNum > 0 && (
                  <div className="p-4 bg-gradient-to-r from-red-50 to-orange-50 border-l-4 border-red-600 rounded-lg text-3xs font-bold text-red-800 uppercase tracking-widest leading-relaxed shadow-md shadow-red-200/40">
                    <div className="flex items-center gap-2 mb-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>CRITICAL WARNING</span>
                    </div>
                    <span>Insufficient raw material stock available. Proceeding may deplete inventory below minimum thresholds and trigger low-stock alerts.</span>
                  </div>
                )}
              </div>
            ) : prodProductCode ? (
              <div className="space-y-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center">
                <div className="text-sm font-semibold text-slate-700">Unit-based production</div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  This product does not use a recipe. Enter the unit count directly and the system will record the production batch without material consumption.
                </p>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 text-xs italic">
                Choose a product from the selector to view live manufacturing calculations.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. PRODUCTION HISTORY TABLE */}
      {activeSubTab === 'history' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-slate-200">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
              <History className="w-5 h-5 text-[#15566D]" />
              <span>Production Casting Ledger</span>
            </h3>

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={filterProduct}
                onChange={(e) => setFilterProduct(e.target.value)}
                className="bg-[#F3FAFC] border border-slate-200 rounded-xl p-2 font-semibold text-slate-700 outline-none focus:border-[#15566D] focus:ring-2 focus:ring-[#15566D]/10"
              >
                <option value="All">All Products</option>
                {products.map(p => (
                  <option key={p.code} value={p.code}>{p.name}</option>
                ))}
              </select>

              <select
                value={filterPeriod}
                onChange={(e) => setFilterPeriod(e.target.value)}
                className="bg-[#F3FAFC] border border-slate-200 rounded-xl p-2 font-semibold text-slate-700 outline-none focus:border-[#15566D] focus:ring-2 focus:ring-[#15566D]/10"
              >
                <option value="All">All Time</option>
                <option value="Today">Today</option>
                <option value="Week">This Week</option>
                <option value="Month">This Month</option>
                <option value="Year">This Year</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="pb-3 font-semibold">Date</th>
                  <th className="pb-3 font-semibold">Batch ID</th>
                  <th className="pb-3 font-semibold">Product</th>
                  <th className="pb-3 font-semibold">Quantity</th>
                  <th className="pb-3 font-semibold">Notes / Shift Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map(entry => (
                  <tr key={entry.id} className="hover:bg-[#F5FAFC] transition-colors">
                    <td className="py-3 text-slate-500 font-medium">{entry.date}</td>
                    <td className="py-3 font-bold text-slate-800 font-mono">{entry.id}</td>
                    <td className="py-3 text-slate-700 font-semibold">
                      {entry.productName} <span className="text-[10px] font-medium text-slate-400">({entry.productCode})</span>
                    </td>
                    <td className="py-3 font-extrabold text-[#15566D]">+{entry.quantity.toLocaleString()} Pcs</td>
                    <td className="py-3 text-slate-500 italic max-w-xs truncate">{entry.notes}</td>
                  </tr>
                ))}
                {filteredHistory.length === 0 && (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-slate-400 italic">
                      No production history matches your filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}