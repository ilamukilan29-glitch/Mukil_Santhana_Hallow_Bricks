import React, { useState, useEffect } from 'react';
import {
  Search,
  Calendar,
  X,
  Download,
  Share2,
  Trash2,
  FileText,
  Filter,
  DollarSign,
  AlertOctagon,
  ArrowRight,
  RefreshCw,
  Mail,
  MessageSquare
} from 'lucide-react';
import InvoiceTemplate from './InvoiceTemplate';
import { downloadInvoiceTemplate } from '../services/invoicePdf';

export default function Sales({ state, updateState, addToast, initialInvoiceId }) {
  const { sales, products, settings } = state;
  const [selectedSaleId, setSelectedSaleId] = useState(null); // Selected sale for modal

  useEffect(() => {
    if (initialInvoiceId) {
      setSelectedSaleId(initialInvoiceId);
    }
  }, [initialInvoiceId]);

  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('All'); // 'Today' | 'Week' | 'Month' | 'Year' | 'All' | 'Custom'
  const [filterProduct, setFilterProduct] = useState('All');

  // Custom date range state
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Helper currency formatting in Rupees
  const formatVal = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const selectedSale = sales.find(s => s.id === selectedSaleId);

  // Filter Sales list based on query, date ranges, and products
  const getFilteredSales = () => {
    return sales.filter(sale => {
      // 1. Search Query Match
      const matchesSearch =
        sale.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        sale.customerName.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      // 2. Product Match
      const matchesProduct = filterProduct === 'All' || sale.items.some(i => i.productCode === filterProduct);
      if (!matchesProduct) return false;

      // 3. Date Range Match
      const itemDateParts = sale.date.split('-'); // DD-MM-YYYY
      const itemDate = new Date(`${itemDateParts[2]}-${itemDateParts[1]}-${itemDateParts[0]}`);
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

      if (dateFilter === 'Today') {
        return itemDate.getTime() === todayStart.getTime();
      } else if (dateFilter === 'Week') {
        const diff = today.getDate() - today.getDay() + (today.getDay() === 0 ? -6 : 1);
        const mon = new Date(today.setDate(diff));
        mon.setHours(0, 0, 0, 0);
        return itemDate >= mon;
      } else if (dateFilter === 'Month') {
        const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        return itemDate >= startOfMonth;
      } else if (dateFilter === 'Year') {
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

  const filteredSales = getFilteredSales();

  // Sum total sales (excluding Cancelled/Void sales)
  const totalPeriodSales = filteredSales
    .filter(s => s.status !== 'Void' && s.status !== 'Cancelled')
    .reduce((sum, s) => sum + s.grandTotal, 0);

  // Void/Cancel invoice action: restores product stock levels and updates invoice status
  const handleVoidInvoice = (invoiceId) => {
    const saleToVoid = sales.find(s => s.id === invoiceId);
    if (!saleToVoid) return;

    if (saleToVoid.status === 'Void' || saleToVoid.status === 'Cancelled') {
      addToast('This invoice is already voided.', 'warning');
      return;
    }

    const confirmVoid = window.confirm(
      `Are you sure you want to VOID Invoice: ${invoiceId}?\n\nThis will cancel the sale, mark it as 'Void' in history, and RESTORE ${saleToVoid.items.reduce((acc, curr) => acc + curr.quantity, 0)} units back to product stock levels.`
    );

    if (!confirmVoid) return;

    // 1. Restore product stock levels
    const updatedProducts = products.map(p => {
      const soldItem = saleToVoid.items.find(item => item.productCode === p.code);
      if (soldItem) {
        return {
          ...p,
          stock: p.stock + soldItem.quantity
        };
      }
      return p;
    });

    // 2. Mark invoice status as Void
    const updatedSales = sales.map(s => {
      if (s.id === invoiceId) {
        return {
          ...s,
          status: 'Void'
        };
      }
      return s;
    });

    // 3. Update global state
    updateState({
      products: updatedProducts,
      sales: updatedSales
    });

    addToast(`Invoice ${invoiceId} voided successfully. Product stock restored!`, 'info');
    setSelectedSaleId(null); // Close modal
  };

  const handleDownloadInvoice = async () => {
    try {
      const invoiceElement = document.querySelector('#invoice-print-area .template-invoice');
      await downloadInvoiceTemplate(invoiceElement, selectedSale.id);
      addToast('Invoice downloaded successfully.', 'success');
    } catch (err) {
      addToast(`Download failed: ${err.response?.data?.message || 'Unable to download invoice.'}`, 'error');
    }
  };

  const handlePaymentStatus = (invoiceId, status) => {
    const updatedSales = sales.map(sale => sale.id === invoiceId ? { ...sale, status } : sale);
    updateState({ sales: updatedSales });
    addToast(`Invoice marked as ${status.toLowerCase()}.`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Sales History Logs</h1>
          <p className="text-sm text-slate-500 mt-1">Review invoices, search customers, and adjust/void billing transactions.</p>
        </div>
      </div>

      {/* Overview totals card */}
      <div className="bg-[#29525F] p-6 rounded-2xl border border-indigo-700 text-white shadow-md flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <span className="text-2xs font-semibold text-indigo-200 uppercase tracking-wider block">Selected Period Net Sales</span>
          <h2 className="text-2xl font-extrabold mt-1">{formatVal(totalPeriodSales)}</h2>
        </div>
        <div className="text-right text-xs text-indigo-200">
          <p className="font-bold text-white">{filteredSales.length} total invoice entries</p>
          <p className="mt-0.5">Excludes voided/cancelled transactions</p>
        </div>
      </div>

      {/* Filter / Search Control Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative max-w-xs w-full">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search Invoice ID or Customer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
            />
          </div>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={filterProduct}
              onChange={(e) => setFilterProduct(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-semibold text-slate-700 focus:outline-none"
            >
              <option value="All">All Products</option>
              {products.map(p => (
                <option key={p.code} value={p.code}>{p.name}</option>
              ))}
            </select>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 font-semibold text-slate-700 focus:outline-none"
            >
              <option value="All">All Time</option>
              <option value="Today">Today</option>
              <option value="Week">This Week</option>
              <option value="Month">This Month</option>
              <option value="Year">This Year</option>
              <option value="Custom">Custom Date Range</option>
            </select>
          </div>
        </div>

        {/* Custom date range panel */}
        {dateFilter === 'Custom' && (
          <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs self-start">
            <span className="font-semibold text-slate-500">From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg p-1.5 px-2 text-slate-700 focus:outline-none"
            />
            <span className="font-semibold text-slate-500">To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg p-1.5 px-2 text-slate-700 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Main Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-400 font-semibold uppercase tracking-wider">
                <th className="p-4 font-semibold">Invoice No</th>
                <th className="p-4 font-semibold">Date</th>
                <th className="p-4 font-semibold">Customer</th>
                <th className="p-4 font-semibold">Products Sold</th>
                <th className="p-4 font-semibold text-right">Subtotal</th>
                <th className="p-4 font-semibold text-right">Transport</th>
                <th className="p-4 font-semibold text-right">Grand Total</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 text-center font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredSales.map(sale => (
                <tr key={sale.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="p-4 font-bold text-slate-850 font-mono">{sale.id}</td>
                  <td className="p-4 text-slate-500">{sale.date}</td>
                  <td className="p-4 font-semibold text-slate-700">{sale.customerName}</td>
                  <td className="p-4 text-slate-600 font-medium max-w-xs truncate">
                    {sale.items.map(i => `${i.productName.replace(' Solid Block', '').replace(' Well Ring', '')} (x${i.quantity})`).join(' + ')}
                  </td>
                  <td className="p-4 text-right font-medium text-slate-600">{formatVal(sale.subtotal)}</td>
                  <td className="p-4 text-right font-medium text-slate-600">+{formatVal(sale.transportCharge)}</td>
                  <td className="p-4 text-right font-black text-slate-800">{formatVal(sale.grandTotal)}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-3xs font-extrabold tracking-wider uppercase ${sale.status === 'Paid'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                      }`}>
                      {sale.status}
                    </span>
                  </td>
                  <td className="p-4 text-center space-x-2">
                    <button
                      onClick={() => setSelectedSaleId(sale.id)}
                      className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-650 rounded-lg font-bold transition-all"
                    >
                      Details
                    </button>
                  </td>
                </tr>
              ))}
              {filteredSales.length === 0 && (
                <tr>
                  <td colSpan="9" className="p-8 text-center text-slate-400 italic">
                    No sales matches found matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sale Details Modal */}
      {selectedSaleId && selectedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all my-8">

            {/* Header Actions */}
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 no-print">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h3 className="font-extrabold text-slate-800 text-sm">Invoice details: {selectedSale.id}</h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadInvoice}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold rounded-lg shadow-2xs hover:shadow-xs flex items-center gap-1 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  onClick={() => addToast('WhatsApp sharing template copied!', 'success')}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg flex items-center gap-1 transition-all"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </button>
                {selectedSale.status !== 'Void' && selectedSale.status !== 'Cancelled' && (
                  <button
                    onClick={() => handlePaymentStatus(selectedSale.id, selectedSale.status === 'Paid' ? 'Pending' : 'Paid')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1 transition-all ${selectedSale.status === 'Paid'
                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                      }`}
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>Mark as {selectedSale.status === 'Paid' ? 'Pending' : 'Paid'}</span>
                  </button>
                )}
                {selectedSale.status !== 'Void' && selectedSale.status !== 'Cancelled' && (
                  <button
                    onClick={() => handleVoidInvoice(selectedSale.id)}
                    className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-lg flex items-center gap-1 transition-all"
                  >
                    <AlertOctagon className="w-3.5 h-3.5" />
                    <span>Void Bill</span>
                  </button>
                )}
                <button
                  onClick={() => setSelectedSaleId(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 border border-slate-200 bg-white ml-2"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Document sheet */}
            <div className="p-8 max-h-[60vh] overflow-y-auto" id="invoice-print-area">
              <InvoiceTemplate sale={selectedSale} settings={settings} formatVal={formatVal} />
              <div className="hidden">
                <div className="hidden space-y-8 max-w-2xl mx-auto bg-white text-slate-800 text-xs">

                  {/* Invoice Header details */}
                  <div className="flex justify-between items-start gap-4">
                    {/* Logo metadata */}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black text-xs">
                          SM
                        </div>
                        <h1 className="text-sm font-extrabold text-slate-900 leading-none">
                          {settings.companyName || 'Sri Murugan Hallow Bricks'}
                        </h1>
                      </div>
                      <p className="text-[10px] text-slate-500 max-w-xs">
                        {settings.companyAddress || 'SF No. 124/2, Bypass Road, Namakkal, TN, 637001'}
                      </p>
                      {/* GST removed */}
                      <p className="text-[10px] text-slate-500">
                        Ph: {settings.companyPhone || '+91 99440 12345'}
                      </p>
                    </div>

                    {/* Meta */}
                    <div className="text-right">
                      <h2 className="text-base font-black text-indigo-600 tracking-wider">TAX INVOICE</h2>
                      <div className="mt-4 space-y-1 text-[10px]">
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400 font-semibold">Invoice No:</span>
                          <span className="font-bold text-slate-800 font-mono">{selectedSale.id}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400 font-semibold">Date:</span>
                          <span className="font-bold text-slate-800">{selectedSale.date}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-slate-400 font-semibold">Status:</span>
                          <span className={`font-bold uppercase ${selectedSale.status === 'Paid' ? 'text-emerald-600' : 'text-rose-500'}`}>
                            {selectedSale.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="h-px bg-slate-100 w-full" />

                  {/* Billed customer */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">Billed To</h3>
                      <p className="font-bold text-slate-800 text-sm leading-normal">{selectedSale.customerName}</p>
                      {selectedSale.customerPhone && (
                        <p className="text-slate-500 mt-1">Ph: +91 {selectedSale.customerPhone}</p>
                      )}
                      {selectedSale.customerAddress && (
                        <p className="text-slate-500 mt-0.5 leading-relaxed max-w-xs">{selectedSale.customerAddress}</p>
                      )}
                    </div>
                    {/* Customer GST removed */}
                  </div>

                  {/* Items List */}
                  <div className="border border-slate-100 rounded-xl overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-[10px] text-slate-500 font-extrabold uppercase border-b border-slate-100">
                          <th className="p-3">S.No</th>
                          <th className="p-3">Product Description</th>
                          <th className="p-3 text-right">Qty</th>
                          <th className="p-3 text-right">Rate</th>
                          <th className="p-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedSale.items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="p-3 text-slate-400 font-semibold">{idx + 1}</td>
                            <td className="p-3 font-semibold text-slate-700">{item.productName}</td>
                            <td className="p-3 text-right text-slate-600 font-bold">{item.quantity.toLocaleString()}</td>
                            <td className="p-3 text-right text-slate-600 font-bold">{formatVal(item.rate)}</td>
                            <td className="p-3 text-right text-slate-800 font-black">{formatVal(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Calculations Summary block */}
                  <div className="flex justify-end">
                    <div className="w-64 space-y-2 text-[10px] font-bold text-slate-500">
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span className="text-slate-800">{formatVal(selectedSale.subtotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Transport Charge</span>
                        <span className="text-slate-800">+{formatVal(selectedSale.transportCharge)}</span>
                      </div>

                      <div className="h-px bg-slate-100 w-full" />

                      <div className="flex justify-between text-xs font-black text-slate-800">
                        <span className="uppercase text-slate-450 text-2xs">Grand Total</span>
                        <span className="text-indigo-655 text-sm font-black">{formatVal(selectedSale.grandTotal)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="h-px bg-slate-100 w-full" />

                  <div className="text-center text-[10px] text-slate-400 font-bold pt-4">
                    {settings.footerMessage || 'Thank you for your business. Quality is our identity.'}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end no-print">
                <button
                  onClick={() => setSelectedSaleId(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-505 hover:bg-slate-50 text-xs font-semibold rounded-xl"
                >
                  Close Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
