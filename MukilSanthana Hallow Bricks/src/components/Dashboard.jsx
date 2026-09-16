import React, { useState } from 'react';
import { CustomChart } from './CustomChart';
import { getExpenseCategoryColor } from '../utils/expenseColors';
import {
  TrendingUp,
  Package,
  DollarSign,
  Layers,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Clock
} from 'lucide-react';

export default function Dashboard({
  state,
  onNavigate,
  onViewInvoice
}) {
  const { products, rawMaterials, sales, expenses, expenseCategories = [], productionHistory } = state;
  const [salesPeriod, setSalesPeriod] = useState('Weekly'); // 'Daily' | 'Weekly' | 'Monthly' | 'Yearly'

  // Helper to format currency
  const formatRupee = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  // 1. CALCULATE TOP CARD METRICS
  const todayStr = new Date().toLocaleDateString('en-GB').replace(/\//g, '-'); // DD-MM-YYYY

  // Today's Sales
  const todaySalesVal = sales
    .filter(s => s.date === todayStr && s.status !== 'Void')
    .reduce((sum, s) => sum + s.grandTotal, 0);

  // Today's Production
  const todayProductionVal = productionHistory
    .filter(p => p.date === todayStr)
    .reduce((sum, p) => sum + p.quantity, 0);

  // Today's Expenses
  const todayExpensesVal = expenses
    .filter(e => e.date === todayStr)
    .reduce((sum, e) => sum + e.amount, 0);

  // Total Product Stock
  const totalProductStockVal = products.reduce((sum, p) => sum + p.stock, 0);

  // This Month's Sales (current month matching)
  const currentMonthStr = todayStr.substring(3); // MM-YYYY
  const monthlySalesVal = sales
    .filter(s => s.date.endsWith(currentMonthStr) && s.status !== 'Void')
    .reduce((sum, s) => sum + s.grandTotal, 0);

  // 2. CHECK RAW MATERIAL STOCK STATUS
  const lowMaterials = rawMaterials.filter(rm => rm.stock <= rm.minStock);
  const rawMaterialStatus = lowMaterials.length > 0 ? 'Low Stock' : 'Good';

  // 3. CHART DATA GENERATION

  // Sales Overview Data Based on period selection
  const getSalesChartData = () => {
    const activeSales = sales.filter(sale => sale.status !== 'Void' && sale.status !== 'Cancelled');
    const buckets = new Map();

    activeSales.forEach(sale => {
      const [day, month, year] = sale.date.split('-').map(Number);
      const date = new Date(year, month - 1, day);
      let label;
      if (salesPeriod === 'Daily') label = `${String(date.getHours()).padStart(2, '0')}:00`;
      if (salesPeriod === 'Weekly') label = date.toLocaleDateString('en-IN', { weekday: 'short' });
      if (salesPeriod === 'Monthly') label = `Week ${Math.ceil(date.getDate() / 7)}`;
      if (salesPeriod === 'Yearly') label = date.toLocaleDateString('en-IN', { month: 'short' });
      buckets.set(label, (buckets.get(label) || 0) + Number(sale.grandTotal || 0));
    });

    return Array.from(buckets, ([label, value]) => ({ label, value }));
  };

  // Production Overview Data (quantity produced per product)
  // Summarize production history by product
  const getProductionChartData = () => {
    return products.map(prod => {
      const prodSum = productionHistory
        .filter(p => p.productCode === prod.code)
        .reduce((sum, p) => sum + p.quantity, 0);

      return {
        label: prod.name.replace(' Solid Block', '').replace(' Well Ring', ''),
        value: prodSum,
        color: '#4f46e5'
      };
    });
  };

  // Expenses Overview Data (grouping by categories)
  const getExpensesChartData = () => {
    const categoryNames = [...new Map(
      [...expenseCategories, ...expenses.map(expense => ({ name: expense.category }))]
        .map(category => [String(category.name || '').trim().toLowerCase(), String(category.name || '').trim()])
        .filter(([, name]) => name)
    ).values()];

    return categoryNames.map(categoryName => {
      const sum = expenses
        .filter(e => e.category === categoryName)
        .reduce((acc, curr) => acc + curr.amount, 0);

      return {
        label: categoryName.replace(' Bill', ''),
        value: sum || 0,
        color: getExpenseCategoryColor(categoryName)
      };
    }).filter(c => c.value > 0);
  };

  // 4. LOW STOCK ITEMS (Raw Materials & Products)
  const lowStockAlerts = [];
  rawMaterials.forEach(rm => {
    if (rm.stock <= rm.minStock) {
      lowStockAlerts.push({
        id: `rm-${rm.code}`,
        type: 'Raw Material',
        name: rm.name,
        qty: `${rm.stock} ${rm.unit}`,
        tab: 'Raw Materials',
        severity: rm.stock === 0 ? 'critical' : 'warning'
      });
    }
  });
  products.forEach(p => {
    if (p.stock <= p.minStock) {
      lowStockAlerts.push({
        id: `p-${p.code}`,
        type: 'Product',
        name: p.name,
        qty: `${p.stock} Pcs`,
        tab: 'Products',
        severity: p.stock === 0 ? 'critical' : 'warning'
      });
    }
  });

  return (
    <div className="dashboard-shell space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Welcome Back, Muthumari !</h1>
          <p className="text-sm text-slate-500 mt-1">Here is a quick overview of Mukil Santhana Hallow Bricks operations today.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl text-slate-600 text-sm font-semibold self-start">
          <Calendar className="w-4 h-4 text-indigo-600" />
          <span>{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
        </div>
      </div>

      {/* Summary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Today's Sales */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Sales</span>
            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-xl font-extrabold text-slate-800 truncate">{formatRupee(todaySalesVal)}</h3>
            <p className="text-2xs text-emerald-600 font-semibold flex items-center gap-1 mt-1">
              <TrendingUp className="w-3 h-3" />
              <span>+12% vs yesterday</span>
            </p>
          </div>
        </div>

        {/* Today's Production */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Prod</span>
            <div className="p-2.5 bg-sky-50 text-sky-600 rounded-xl">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-xl font-extrabold text-slate-800 truncate">{todayProductionVal.toLocaleString()} Units</h3>
            <p className="text-2xs text-slate-400 font-medium mt-1">Daily targeted quota: 3,000</p>
          </div>
        </div>

        {/* Today's Expenses */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Expenses</span>
            <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-xl font-extrabold text-slate-800 truncate">{formatRupee(todayExpensesVal)}</h3>
            <p className="text-2xs text-slate-400 font-medium mt-1">Excluding monthly bills</p>
          </div>
        </div>

        {/* Total Product Stock */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Product Stock</span>
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-xl font-extrabold text-slate-800 truncate">{totalProductStockVal.toLocaleString()} Units</h3>
            <p className="text-2xs text-slate-500 font-medium mt-1">Across all product sizes</p>
          </div>
        </div>

        {/* Raw Material Stock Status */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Raw Mat Stock</span>
            <div className={`p-2.5 rounded-xl ${rawMaterialStatus === 'Low Stock' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className={`text-xl font-extrabold truncate ${rawMaterialStatus === 'Low Stock' ? 'text-amber-600' : 'text-slate-800'}`}>
              {rawMaterialStatus === 'Low Stock' ? 'Low Stock' : 'Available'}
            </h3>
            <p className="text-2xs text-slate-500 font-medium mt-1">
              {lowMaterials.length > 0 ? `${lowMaterials.length} item(s) below safety line` : 'All items in safe stock'}
            </p>
          </div>
        </div>

        {/* This Month's Sales */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Monthly Sales</span>
            <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-xl font-extrabold text-slate-800 truncate">{formatRupee(monthlySalesVal)}</h3>
            <p className="text-2xs text-emerald-600 font-semibold flex items-center gap-1 mt-1">
              <span>Current month totals</span>
            </p>
          </div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Sales Overview Line Chart */}
        <div className="xl:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-800">Sales Overview</h2>
              <p className="text-2xs text-slate-400 mt-0.5">Track growth trends across different durations</p>
            </div>
            <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100">
              {['Daily', 'Weekly', 'Monthly', 'Yearly'].map(period => (
                <button
                  key={period}
                  onClick={() => setSalesPeriod(period)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${salesPeriod === period
                    ? 'bg-white text-indigo-600 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                    }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
          <CustomChart type="line" data={getSalesChartData()} height={220} />
        </div>

        {/* Expenses Category Breakout */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-800">Expenses Breakdown</h2>
            <p className="text-2xs text-slate-400 mt-0.5">Category-wise resource allocations</p>
          </div>
          {getExpensesChartData().length > 0 ? (
            <CustomChart type="doughnut" data={getExpensesChartData()} height={220} />
          ) : (
            <div className="flex items-center justify-center h-48 text-xs text-slate-400 italic">
              No expenses recorded yet.
            </div>
          )}
        </div>
      </div>

      {/* Production Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-800">Production Overview</h2>
          <p className="text-2xs text-slate-400 mt-0.5">Casting volumes (total Units produced by product types)</p>
        </div>
        <CustomChart type="bar" data={getProductionChartData()} height={220} />
      </div>

      {/* Low Stock Alerts & Recent Sales grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Alerts panel with glassmorphism */}
        <div className="bg-white p-6 rounded-2xl border border-[#1d4d5b]/10 shadow-[0_10px_25px_rgba(29,77,91,0.04)] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-[#1d4d5b]/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-[#1d4d5b]" />
              </div>
              <span>Stock Alerts</span>
            </h2>
            {lowStockAlerts.length > 0 && (
              <span className="text-2xs font-bold bg-[#1d4d5b]/10 text-[#1d4d5b] px-2 py-1 rounded-full">
                {lowStockAlerts.length} Alert{lowStockAlerts.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          <div className="space-y-3 flex-grow overflow-y-auto max-h-[320px]">
            {lowStockAlerts.length > 0 ? (
              lowStockAlerts.map(alert => (
                <div
                  key={alert.id}
                  className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all ${alert.severity === 'critical'
                    ? 'bg-[#1d4d5b]/5 border-[#1d4d5b]/15 hover:bg-[#1d4d5b]/10'
                    : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                    }`}
                >
                  <div className="min-w-0">
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider ${alert.severity === 'critical' ? 'bg-[#1d4d5b] text-white' : 'bg-slate-200 text-slate-700'
                      }`}>
                      {alert.type}
                    </span>
                    <h4 className="text-sm font-black text-slate-800 mt-2">{alert.name}</h4>
                    <p className="text-xs text-slate-600 mt-1 font-semibold">Remaining: <span className="text-[#1d4d5b]">{alert.qty}</span></p>
                  </div>
                  <button
                    onClick={() => onNavigate(alert.tab)}
                    className="px-3 py-2 text-xs font-bold bg-[#1d4d5b] text-white rounded-lg hover:bg-[#163d49] transition-colors shrink-0"
                  >
                    View
                  </button>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400 text-center">
                <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mb-3">
                  <Package className="w-8 h-8 text-emerald-600" />
                </div>
                <span className="text-sm font-semibold text-slate-700">All stocks are healthy</span>
                <span className="text-xs text-slate-500 mt-1">No items below threshold levels</span>
              </div>
            )}
          </div>
        </div>

        {/* Recent sales */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-800">Recent Invoices</h2>
            <button
              onClick={() => onNavigate('Sales')}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="pb-3 font-semibold">Invoice No</th>
                  <th className="pb-3 font-semibold">Customer</th>
                  <th className="pb-3 font-semibold">Date</th>
                  <th className="pb-3 font-semibold">Amount</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {sales.slice(0, 5).map(sale => (
                  <tr key={sale.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 font-semibold text-slate-800">{sale.id}</td>
                    <td className="py-3 text-slate-600 font-medium">{sale.customerName}</td>
                    <td className="py-3 text-slate-500">{sale.date}</td>
                    <td className="py-3 font-bold text-slate-800">{formatRupee(sale.grandTotal)}</td>
                    <td className="py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-3xs font-extrabold tracking-wider uppercase ${sale.status === 'Paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : sale.status === 'Cancelled' || sale.status === 'Void'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-amber-100 text-amber-800'
                        }`}>
                        {sale.status}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => onViewInvoice(sale)}
                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-md font-semibold transition-colors"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
                {sales.length === 0 && (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-slate-400 italic">
                      No invoices recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
