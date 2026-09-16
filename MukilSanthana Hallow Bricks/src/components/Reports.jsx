import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BarChart,
  TrendingUp,
  Layers,
  DollarSign,
  Calendar,
  Download,
  Filter,
  FileText,
  Package,
  Activity
} from 'lucide-react';
import { CustomChart } from './CustomChart';

export default function Reports({ state, addToast }) {
  const { sales, productionHistory, rawMaterials, expenses, expenseCategories = [], recipeLines = [], products } = state;
  const [reportType, setReportType] = useState('Sales'); // 'Sales' | 'Production' | 'RawMaterial' | 'Expenses' | 'Stock'
  const [period, setPeriod] = useState('This Month'); // 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom'

  // Custom dates
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Currency / formatting helper
  const formatRupee = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  // Helper date checker
  const isDateInPeriod = (dateStr) => {
    const parts = dateStr.split('-'); // DD-MM-YYYY
    const itemDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    if (period === 'Today') {
      return itemDate.getTime() === todayStart.getTime();
    } else if (period === 'This Week') {
      const diff = today.getDate() - today.getDay() + (today.getDay() === 0 ? -6 : 1);
      const mon = new Date(today.setDate(diff));
      mon.setHours(0, 0, 0, 0);
      return itemDate >= mon;
    } else if (period === 'This Month') {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      return itemDate >= startOfMonth;
    } else if (period === 'This Year') {
      const startOfYear = new Date(today.getFullYear(), 0, 1);
      return itemDate >= startOfYear;
    } else if (period === 'Custom') {
      if (!startDate || !endDate) return true;
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      return itemDate >= start && itemDate <= end;
    }
    return true;
  };

  // 1. DATA FILTERS FOR REPORTS
  const getFilteredSales = () => sales.filter(s => isDateInPeriod(s.date) && s.status !== 'Void' && s.status !== 'Cancelled');
  const getFilteredProd = () => productionHistory.filter(p => isDateInPeriod(p.date));
  const getFilteredExp = () => expenses.filter(e => isDateInPeriod(e.date));

  const getStockStatus = (stock, minimum) => {
    const current = Number(stock || 0);
    const threshold = Number(minimum || 0);
    if (current <= 0) return { label: 'Critical', className: 'bg-rose-50 text-rose-700 border-rose-200' };
    if (current <= threshold) return { label: 'Low', className: 'bg-amber-50 text-amber-700 border-amber-200' };
    if (current <= threshold * 2) return { label: 'Watch', className: 'bg-sky-50 text-sky-700 border-sky-200' };
    return { label: 'Healthy', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  };

  const getExportData = () => {
    if (reportType === 'Sales') {
      return {
        headers: ['Invoice No', 'Date', 'Customer', 'Items Volume', 'Subtotal', 'Grand Total'],
        rows: getFilteredSales().map(sale => [
          sale.id,
          sale.date,
          sale.customerName,
          sale.items.reduce((total, item) => total + Number(item.quantity || 0), 0),
          sale.subtotal,
          sale.grandTotal
        ])
      };
    }

    if (reportType === 'Production') {
      return {
        headers: ['Date', 'Batch Reference', 'Product Name', 'Quantity Produced'],
        rows: getFilteredProd().map(entry => [entry.date, entry.id, entry.productName, entry.quantity])
      };
    }

    if (reportType === 'Expenses') {
      return {
        headers: ['Date', 'Expense ID', 'Category', 'Amount Paid', 'Description Memo'],
        rows: getFilteredExp().map(expense => [expense.date, expense.id, expense.category, expense.amount, expense.description])
      };
    }

    if (reportType === 'Stock') {
      return {
        headers: ['Item Name', 'Type', 'Minimum Threshold', 'Current Available Stock', 'Status'],
        rows: [
          ...products.map(product => [product.name, `Product (${product.code})`, product.minStock, product.stock, getStockStatus(product.stock, product.minStock).label]),
          ...rawMaterials.map(material => [material.name, `Raw Material (${material.code})`, material.minStock, material.stock, getStockStatus(material.stock, material.minStock).label])
        ]
      };
    }

    return {
      headers: ['Raw Material', 'Available Stock', 'Period Usage'],
      rows: rawMaterials.map(material => {
        const usage = getFilteredProd().reduce((total, entry) => {
          const recipe = recipeLines.find(line => line.productCode === entry.productCode && line.materialCode === material.code);
          return total + (recipe ? Number(recipe.quantityPerUnit) * Number(entry.quantity) : 0);
        }, 0);
        return [material.name, material.stock, usage];
      })
    };
  };

  const downloadFile = (content, filename, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExport = (type) => {
    const { headers, rows } = getExportData();
    const filename = `${reportType.toLowerCase()}-report`;

    if (type === 'CSV') {
      const escapeCsv = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
      const csv = [headers, ...rows].map(row => row.map(escapeCsv).join(',')).join('\r\n');
      downloadFile(`\ufeff${csv}`, `${filename}.csv`, 'text/csv;charset=utf-8');
    } else {
      const doc = new jsPDF({ orientation: headers.length > 5 ? 'landscape' : 'portrait' });
      doc.setFontSize(16);
      doc.text(`${reportType} Report`, 14, 16);
      doc.setFontSize(9);
      doc.setTextColor(90, 90, 90);
      doc.text(`Period: ${period}`, 14, 23);
      autoTable(doc, {
        head: [headers],
        body: rows.map(row => row.map(value => String(value ?? ''))),
        startY: 29,
        styles: { fontSize: 8, cellPadding: 2.5 },
        headStyles: { fillColor: [27, 61, 75] },
        alternateRowStyles: { fillColor: [238, 244, 248] }
      });
      doc.save(`${filename}.pdf`);
    }

    addToast(`${reportType} report exported successfully.`, 'success');
  };

  // 3. RENDER LOGIC PER REPORT
  const renderReportContent = () => {
    switch (reportType) {
      case 'Sales':
        const rSales = getFilteredSales();
        const salesSum = rSales.reduce((acc, curr) => acc + curr.grandTotal, 0);
        const transSum = rSales.reduce((acc, curr) => acc + curr.transportCharge, 0);

        // Chart Data for Sales
        const salesChart = rSales.map(sale => ({ label: sale.id, value: Number(sale.grandTotal) }));

        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl">
                <span className="text-2xs text-slate-400 font-bold block uppercase">Net Invoice Revenue</span>
                <span className="text-lg font-black text-slate-800 mt-1 block">{formatRupee(salesSum - transSum)}</span>
              </div>
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl">
                <span className="text-2xs text-slate-400 font-bold block uppercase">Transport Billing</span>
                <span className="text-lg font-black text-slate-800 mt-1 block">+{formatRupee(transSum)}</span>
              </div>
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl">
                <span className="text-2xs text-slate-400 font-bold block uppercase">Total Grand Sales</span>
                <span className="text-lg font-black text-[#29525F] mt-1 block">{formatRupee(salesSum)}</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-100">
              <h4 className="text-xs font-bold text-slate-700 mb-3">Sales Timeline Trend</h4>
              <CustomChart type="line" data={salesChart} height={180} />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-55 text-slate-450 font-extrabold uppercase border-b border-slate-100">
                    <th className="p-3">Invoice No</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3 text-right">Items Volume</th>
                    <th className="p-3 text-right">Subtotal</th>
                    <th className="p-3 text-right">Grand Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {rSales.map(s => (
                    <tr key={s.id}>
                      <td className="p-3 font-bold text-slate-800 font-mono">{s.id}</td>
                      <td className="p-3 text-slate-500">{s.date}</td>
                      <td className="p-3 font-semibold text-slate-700">{s.customerName}</td>
                      <td className="p-3 text-right font-medium text-slate-650">{s.items.reduce((acc, curr) => acc + curr.quantity, 0).toLocaleString()}</td>
                      <td className="p-3 text-right font-medium text-slate-500">{formatRupee(s.subtotal)}</td>
                      <td className="p-3 text-right font-black text-slate-800">{formatRupee(s.grandTotal)}</td>
                    </tr>
                  ))}
                  {rSales.length === 0 && (
                    <tr>
                      <td colSpan="6" className="p-6 text-center text-slate-400 italic">No sales transactions in selected period.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'Production':
        const rProd = getFilteredProd();
        const prodSum = rProd.reduce((acc, curr) => acc + curr.quantity, 0);

        // Group by product
        const prodSummary = products.map(p => {
          const qty = rProd.filter(ph => ph.productCode === p.code).reduce((sum, ph) => sum + ph.quantity, 0);
          return { label: p.name.replace(' Solid Block', '').replace(' Well Ring', ''), value: qty || 0 };
        }).filter(item => item.value > 0);

        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl">
                <span className="text-2xs text-slate-400 font-bold block uppercase">Total Cast Volume</span>
                <span className="text-lg font-black text-slate-800 mt-1 block">{prodSum.toLocaleString()} Pieces</span>
              </div>
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl">
                <span className="text-2xs text-slate-400 font-bold block uppercase">Active Product Sizes Cast</span>
                <span className="text-lg font-black text-slate-800 mt-1 block">{prodSummary.length} Sizes</span>
              </div>
            </div>

            {prodSummary.length > 0 && (
              <div className="bg-white p-4 rounded-xl border border-slate-100">
                <h4 className="text-xs font-bold text-slate-700 mb-3">Casting Breakdown (by product)</h4>
                <CustomChart type="bar" data={prodSummary} height={180} />
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-55 text-slate-450 font-extrabold uppercase border-b border-slate-100">
                    <th className="p-3">Date</th>
                    <th className="p-3">Batch Reference</th>
                    <th className="p-3">Product Name</th>
                    <th className="p-3 text-right">Quantity Produced</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {rProd.map(p => (
                    <tr key={p.id}>
                      <td className="p-3 text-slate-500">{p.date}</td>
                      <td className="p-3 font-bold text-slate-800 font-mono">{p.id}</td>
                      <td className="p-3 font-semibold text-slate-700">{p.productName}</td>
                      <td className="p-3 text-right font-extrabold text-brand-primary">+{p.quantity.toLocaleString()} pcs</td>
                    </tr>
                  ))}
                  {rProd.length === 0 && (
                    <tr>
                      <td colSpan="4" className="p-6 text-center text-slate-400 italic">No production entries logged in selected period.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'RawMaterial':
        // Calculate raw material consumption totals based on production history
        const rProdItems = getFilteredProd();

        let totalChipsUsed = 0;
        let totalDustUsed = 0;
        let totalCementUsed = 0;

        rProdItems.forEach(p => {
          if (p.usages?.length) {
            p.usages.forEach(usage => {
              if (usage.materialCode === 'chips') totalChipsUsed += Number(usage.quantity || 0);
              if (usage.materialCode === 'dust') totalDustUsed += Number(usage.quantity || 0);
              if (usage.materialCode === 'cement') totalCementUsed += Number(usage.quantity || 0);
            });
            return;
          }
          const rec = recipeLines
            .filter(line => line.productCode === p.productCode)
            .reduce((recipe, line) => ({ ...recipe, [line.materialCode]: line.quantityPerUnit }), null);
          if (rec) {
            totalChipsUsed += rec.chips * p.quantity;
            totalDustUsed += rec.dust * p.quantity;
            totalCementUsed += rec.cement * p.quantity;
          }
        });

        const matSummaryChart = [
          { label: 'Chips (Units)', value: totalChipsUsed, color: '#3b82f6' },
          { label: 'Dust (Units)', value: totalDustUsed, color: '#f59e0b' },
          { label: 'Cement (Pkgs)', value: totalCementUsed, color: '#10b981' }
        ];

        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl">
                <span className="text-2xs text-slate-400 font-bold block uppercase">1/4" Stone Chips Consumption</span>
                <span className="text-lg font-black text-slate-805 mt-1 block">{totalChipsUsed.toFixed(1)} Units</span>
              </div>
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl">
                <span className="text-2xs text-slate-400 font-bold block uppercase">Stone Dust Consumption</span>
                <span className="text-lg font-black text-slate-805 mt-1 block">{totalDustUsed.toFixed(1)} Units</span>
              </div>
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl">
                <span className="text-2xs text-slate-400 font-bold block uppercase">Cement Consumption</span>
                <span className="text-lg font-black text-slate-805 mt-1 block">{totalCementUsed.toFixed(0)} Packages</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-100">
              <h4 className="text-xs font-bold text-slate-700 mb-3">Resource Usage Breakdown</h4>
              <CustomChart type="bar" data={matSummaryChart} height={185} />
            </div>

            {/* List details */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-55 text-slate-450 font-extrabold uppercase border-b border-slate-100">
                    <th className="p-3">Raw Material Type</th>
                    <th className="p-3 text-right">Available Balance Stock</th>
                    <th className="p-3 text-right">Period Usage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {rawMaterials.map(rm => {
                    let usage = 0;
                    if (rm.code === 'chips') usage = totalChipsUsed;
                    if (rm.code === 'dust') usage = totalDustUsed;
                    if (rm.code === 'cement') usage = totalCementUsed;

                    return (
                      <tr key={rm.code}>
                        <td className="p-3 font-semibold text-slate-750">{rm.name}</td>
                        <td className="p-3 text-right font-extrabold text-slate-800">{rm.stock} {rm.unit}</td>
                        <td className="p-3 text-right font-black text-brand-primary">-{usage.toFixed(1)} {rm.unit}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'Expenses':
        const rExp = getFilteredExp();
        const expSum = rExp.reduce((acc, curr) => acc + curr.amount, 0);

        const expChart = expenseCategories.map(category => ({
          label: category.name.replace(' Bill', ''),
          value: rExp.filter(e => e.category === category.name).reduce((s, e) => s + e.amount, 0),
          color: category.color
        })).filter(c => c.value > 0);

        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl">
                <span className="text-2xs text-slate-400 font-bold block uppercase">Net Operating Expenses</span>
                <span className="text-lg font-black text-brand-primary mt-1 block">{formatRupee(expSum)}</span>
              </div>
              <div className="bg-slate-50 p-4 border border-slate-100 rounded-xl">
                <span className="text-2xs text-slate-400 font-bold block uppercase">Expense Items Logged</span>
                <span className="text-lg font-black text-slate-805 mt-1 block">{rExp.length} logs</span>
              </div>
            </div>

            {expChart.length > 0 && (
              <div className="bg-white p-6 rounded-xl border border-slate-100 flex flex-col items-center">
                <h4 className="text-xs font-bold text-slate-700 mb-3 self-start">Expense Distribution</h4>
                <CustomChart type="doughnut" data={expChart} height={180} />
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-55 text-slate-450 font-extrabold uppercase border-b border-slate-100">
                    <th className="p-3">Date</th>
                    <th className="p-3">Expense ID</th>
                    <th className="p-3">Category</th>
                    <th className="p-3 text-right">Amount Paid</th>
                    <th className="p-3">Description Memo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {rExp.map(e => (
                    <tr key={e.id}>
                      <td className="p-3 text-slate-505">{e.date}</td>
                      <td className="p-3 font-bold text-slate-800 font-mono">{e.id}</td>
                      <td className="p-3 font-semibold text-slate-700">{e.category}</td>
                      <td className="p-3 text-right font-extrabold text-brand-primary">{formatRupee(e.amount)}</td>
                      <td className="p-3 text-slate-500 italic max-w-xs truncate">{e.description}</td>
                    </tr>
                  ))}
                  {rExp.length === 0 && (
                    <tr>
                      <td colSpan="5" className="p-6 text-center text-slate-400 italic">No expenses in selected period.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'Stock':
        // Generate Stock level comparison: current vs minStock levels
        const prodStockSummary = products.map(p => ({
          label: p.name.replace(' Solid Block', '').replace(' Well Ring', ''),
          value: p.stock
        }));

        return (
          <div className="space-y-6">
            <div className="bg-white p-4 rounded-xl border border-slate-100">
              <h4 className="text-xs font-bold text-slate-700 mb-3">Product Stock Levels (Pieces)</h4>
              <CustomChart type="bar" data={prodStockSummary} height={200} />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-55 text-slate-455 font-extrabold uppercase border-b border-slate-100">
                    <th className="p-3">Item Name</th>
                    <th className="p-3">Type</th>
                    <th className="p-3 text-right">Minimum Threshold</th>
                    <th className="p-3 text-right">Current Available Stock</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {/* Products */}
                  {products.map(p => {
                    const stockStatus = getStockStatus(p.stock, p.minStock);
                    return <tr key={p.code}>
                      <td className="p-3 font-semibold text-slate-700">{p.name}</td>
                      <td className="p-3 text-slate-400">Product ({p.code})</td>
                      <td className="p-3 text-right font-medium text-slate-500">{p.minStock.toLocaleString()} pcs</td>
                      <td className="p-3 text-right font-extrabold text-slate-800">{p.stock.toLocaleString()} pcs</td>
                      <td className="p-3">
                        <span className={`px-3 py-1 rounded-lg text-3xs font-bold uppercase tracking-widest inline-flex items-center gap-1.5 border ${stockStatus.className}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                          {stockStatus.label}
                        </span>
                      </td>
                    </tr>;
                  })}
                  {/* Raw materials */}
                  {rawMaterials.map(rm => {
                    const stockStatus = getStockStatus(rm.stock, rm.minStock);
                    return <tr key={rm.code}>
                      <td className="p-3 font-semibold text-slate-750">{rm.name}</td>
                      <td className="p-3 text-slate-400">Raw Material ({rm.code})</td>
                      <td className="p-3 text-right font-medium text-slate-505">{rm.minStock.toLocaleString()} {rm.unit}</td>
                      <td className="p-3 text-right font-extrabold text-slate-805">{rm.stock.toLocaleString()} {rm.unit}</td>
                      <td className="p-3">
                        <span className={`px-3 py-1 rounded-lg text-3xs font-bold uppercase tracking-widest inline-flex items-center gap-1.5 border ${stockStatus.className}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                          {stockStatus.label}
                        </span>
                      </td>
                    </tr>;
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Reports Hub</h1>
          <p className="text-sm text-slate-500 mt-1">Cross-examine business performance metrics, query operating parameters, and export logs.</p>
        </div>

        {/* Action triggers */}
        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            onClick={() => handleExport('PDF')}
            className="px-3 py-2 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold rounded-xl shadow-2xs hover:shadow-xs flex items-center gap-1.5 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
          <button
            onClick={() => handleExport('CSV')}
            className="px-3 py-2 bg-brand-main hover:bg-brand-secondary hover:text-white text-brand-primary text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Selector Panels card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Report Tab links */}
        <div className="flex flex-wrap gap-1 bg-slate-50 p-1 rounded-xl border border-slate-100">
          {['Sales', 'Production', 'RawMaterial', 'Expenses', 'Stock'].map(tab => (
            <button
              key={tab}
              onClick={() => setReportType(tab)}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-all ${reportType === tab
                ? 'bg-brand-primary text-white shadow-sm'
                : 'text-slate-505 hover:text-slate-700'
                }`}
            >
              {tab === 'RawMaterial' ? 'Raw Materials' : `${tab} Report`}
            </button>
          ))}
        </div>

        {/* Quick Date Filters */}
        <div className="flex items-center gap-2 text-xs self-start md:self-center">
          <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Period:</span>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl p-2 font-bold text-slate-700 focus:outline-none"
          >
            <option value="Today">Today</option>
            <option value="This Week">This Week</option>
            <option value="This Month">This Month</option>
            <option value="This Year">This Year</option>
            <option value="Custom">Custom Date Range</option>
          </select>
        </div>
      </div>

      {/* Custom date range panels */}
      {period === 'Custom' && (
        <div className="bg-white p-4 rounded-xl border border-slate-100 text-xs flex items-center gap-2 self-start max-w-sm">
          <span className="font-semibold text-slate-500">From:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-slate-750"
          />
          <span className="font-semibold text-slate-500">To:</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-slate-750"
          />
        </div>
      )}

      {/* Dynamic Report Content Section */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <h3 className="font-extrabold text-slate-800 text-sm mb-4 pb-2 border-b border-slate-100 flex items-center gap-1.5">
          <Activity className="w-5 h-5 text-brand-primary" />
          <span>{reportType === 'RawMaterial' ? 'Raw Materials Consumption' : `${reportType} Report`} Preview</span>
        </h3>
        {renderReportContent()}
      </div>
    </div>
  );
}
