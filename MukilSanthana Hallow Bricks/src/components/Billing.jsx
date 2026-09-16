import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Save,
  Download,
  Mail,
  MessageSquare,
  FileText,
  X,
  User,
  MapPin,
  Truck,
  ArrowRight
} from 'lucide-react';
import InvoiceTemplate from './InvoiceTemplate';
import { downloadInvoiceTemplate } from '../services/invoicePdf';

export default function Billing({
  state,
  updateState,
  addToast,
  onNavigate
}) {
  const { products, customers, sales, settings } = state;

  // =========================================================
  // Invoice Number
  // =========================================================
  const generateInvoiceNo = () => {
    const nextNum = sales.length + 126;
    return `${settings.invoicePrefix || 'INV-'}${String(nextNum).padStart(6, '0')}`;
  };

  // =========================================================
  // Billing State
  // =========================================================
  const [invoiceNo, setInvoiceNo] = useState('');
  const [billDate, setBillDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerGST, setCustomerGST] = useState('');

  // =========================================================
  // Invoice Items
  // =========================================================
  const [items, setItems] = useState([
    {
      productCode: '',
      quantity: 1,
      rate: 0,
      amount: 0
    }
  ]);

  const [transportCharge, setTransportCharge] = useState(
    settings.defaultTransportCharge || 0
  );
  const [paymentStatus, setPaymentStatus] = useState('Paid');

  // =========================================================
  // Preview State
  // =========================================================
  const [previewSale, setPreviewSale] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // =========================================================
  // Generate Invoice Number
  // =========================================================
  useEffect(() => {
    setInvoiceNo(generateInvoiceNo());
  }, [sales, settings]);

  // =========================================================
  // Customer Name Change
  // =========================================================
  const handleCustomerNameChange = (val) => {
    setCustomerName(val);

    const existing = customers.find(
      (c) =>
        c.name?.toLowerCase() === val.toLowerCase()
    );

    if (existing) {
      setCustomerPhone(existing.phone || '');
      setCustomerAddress(existing.address || '');
      setCustomerGST(existing.gstNumber || '');
    }
  };

  // =========================================================
  // Product Change
  // =========================================================
  const handleItemProductChange = (idx, code) => {
    const prod = products.find(
      (p) => p.code === code
    );

    const newItems = [...items];

    newItems[idx] = {
      ...newItems[idx],
      productCode: code,
      rate: prod ? Number(prod.price || 0) : 0,
      amount:
        Number(newItems[idx].quantity || 0) *
        Number(prod ? prod.price || 0 : 0)
    };

    setItems(newItems);
  };

  // =========================================================
  // Quantity Change
  // =========================================================
  const handleItemQtyChange = (idx, qty) => {
    const newItems = [...items];

    const quantity =
      qty === ''
        ? ''
        : Math.max(0, Number(qty));

    newItems[idx] = {
      ...newItems[idx],
      quantity,
      amount:
        Number(quantity || 0) *
        Number(newItems[idx].rate || 0)
    };

    setItems(newItems);
  };

  // =========================================================
  // Rate Change
  // =========================================================
  const handleItemRateChange = (idx, rate) => {
    const newItems = [...items];

    const newRate =
      rate === ''
        ? ''
        : Math.max(0, Number(rate));

    newItems[idx] = {
      ...newItems[idx],
      rate: newRate,
      amount:
        Number(newItems[idx].quantity || 0) *
        Number(newRate || 0)
    };

    setItems(newItems);
  };

  // =========================================================
  // Remove Row
  // =========================================================
  const removeRow = (idx) => {
    if (items.length === 1) {
      return;
    }

    const newItems = items.filter(
      (_, i) => i !== idx
    );

    setItems(newItems);
  };

  // =========================================================
  // Add Row
  // =========================================================
  const addRow = () => {
    setItems([
      ...items,
      {
        productCode: '',
        quantity: 1,
        rate: 0,
        amount: 0
      }
    ]);
  };

  // =========================================================
  // Totals
  // =========================================================
  const subtotal = items.reduce(
    (sum, item) =>
      sum + Number(item.amount || 0),
    0
  );

  const grandTotal =
    subtotal +
    Number(transportCharge || 0);

  // =========================================================
  // Currency Formatter
  // =========================================================
  const formatVal = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(Number(val || 0));
  };

  // =========================================================
  // Save Invoice
  // =========================================================
  const handleSaveInvoice = async (e) => {
    if (e) {
      e.preventDefault();
    }

    // -------------------------------------------------------
    // Customer Validation
    // -------------------------------------------------------
    if (!customerName.trim()) {
      addToast('Please enter a customer name.', 'error');
      return;
    }

    // -------------------------------------------------------
    // Valid Items
    // -------------------------------------------------------
    const validItems = items.filter(
      (item) =>
        item.productCode &&
        Number(item.quantity) > 0
    );

    if (validItems.length === 0) {
      addToast('Please add at least one product with a quantity greater than zero.', 'error');
      return;
    }

    // -------------------------------------------------------
    // Check Inventory
    // -------------------------------------------------------
    const insufficientItems = [];

    // Group quantities by product
    const quantityByProduct = {};

    validItems.forEach((item) => {
      if (!quantityByProduct[item.productCode]) {
        quantityByProduct[item.productCode] = 0;
      }

      quantityByProduct[item.productCode] += Number(
        item.quantity || 0
      );
    });

    Object.entries(quantityByProduct).forEach(
      ([productCode, quantity]) => {
        const prod = products.find(
          (p) => p.code === productCode
        );

        if (
          prod &&
          Number(prod.stock || 0) < quantity
        ) {
          insufficientItems.push(
            `${prod.name} (Stock: ${prod.stock}, Ordered: ${quantity})`
          );
        }
      }
    );

    // -------------------------------------------------------
    // Insufficient Stock Warning
    // -------------------------------------------------------
    if (insufficientItems.length > 0) {
      addToast(`Insufficient product stock: ${insufficientItems.join(', ')}`, 'error');
      return;
    }

    // -------------------------------------------------------
    // Format Date
    // YYYY-MM-DD -> DD-MM-YYYY
    // -------------------------------------------------------
    const [y, m, d] =
      billDate.split('-');

    const formattedDate =
      `${d}-${m}-${y}`;

    // -------------------------------------------------------
    // Map Sale Items
    // -------------------------------------------------------
    const mappedItems = validItems.map(
      (item) => {
        const prod = products.find(
          (p) => p.code === item.productCode
        );

        return {
          productCode: item.productCode,
          productName: prod
            ? prod.name
            : 'Unknown Product',
          quantity: Number(item.quantity),
          rate: Number(item.rate || 0),
          amount: Number(item.amount || 0)
        };
      }
    );

    // -------------------------------------------------------
    // New Sale
    // -------------------------------------------------------
    const newSale = {
      id: invoiceNo,
      date: formattedDate,

      customerName:
        customerName.trim(),

      customerPhone:
        customerPhone.trim(),

      customerAddress:
        customerAddress.trim(),

      customerGST:
        customerGST.trim(),

      items: mappedItems,

      subtotal,

      transportCharge:
        Number(transportCharge || 0),

      grandTotal,

      status: paymentStatus
    };

    // =======================================================
    // Update Product Stock
    // IMPORTANT:
    // Handles duplicate product rows correctly.
    // =======================================================
    const updatedProducts = products.map(
      (product) => {
        const soldQuantity = validItems
          .filter(
            (item) =>
              item.productCode ===
              product.code
          )
          .reduce(
            (total, item) =>
              total +
              Number(item.quantity || 0),
            0
          );

        if (soldQuantity > 0) {
          return {
            ...product,
            stock: Math.max(
              0,
              Number(product.stock || 0) -
              soldQuantity
            )
          };
        }

        return product;
      }
    );

    // =======================================================
    // Update Customer
    // =======================================================
    let updatedCustomers = [
      ...customers
    ];

    const normalizedCustomerName =
      customerName
        .trim()
        .toLowerCase();

    const customerExists =
      customers.find(
        (c) =>
          c.name?.toLowerCase() ===
          normalizedCustomerName
      );

    if (customerExists) {
      updatedCustomers =
        customers.map((c) => {
          if (
            c.name?.toLowerCase() ===
            normalizedCustomerName
          ) {
            return {
              ...c,

              phone:
                customerPhone.trim() ||
                c.phone,

              address:
                customerAddress.trim() ||
                c.address,

              gstNumber:
                customerGST.trim() ||
                c.gstNumber,

              totalPurchases:
                Number(
                  c.totalPurchases || 0
                ) + grandTotal,

              lastPurchase:
                formattedDate
            };
          }

          return c;
        });
    } else {
      updatedCustomers.push({
        id: `CUST-${Math.floor(
          100 + Math.random() * 900
        )}`,

        name:
          customerName.trim(),

        phone:
          customerPhone.trim() ||
          'N/A',

        address:
          customerAddress.trim() ||
          'N/A',

        gstNumber:
          customerGST.trim() || '',

        totalPurchases:
          grandTotal,

        lastPurchase:
          formattedDate,

        outstanding: 0,

        notes:
          'Created automatically via billing'
      });
    }

    // =======================================================
    // Update Application State
    // =======================================================
    const saved = await updateState({
      products: updatedProducts,

      customers:
        updatedCustomers,

      sales: [
        newSale,
        ...sales
      ]
    });

    if (!saved) return;

    // =======================================================
    // Reset Form
    // =======================================================
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setCustomerGST('');

    setItems([
      {
        productCode: '',
        quantity: 1,
        rate: 0,
        amount: 0
      }
    ]);

    setTransportCharge(
      settings.defaultTransportCharge || 0
    );
    setPaymentStatus('Paid');

    // =======================================================
    // Toast
    // =======================================================
    addToast(
      'Invoice saved successfully! Product stock updated.',
      'success'
    );

    // =======================================================
    // Preview
    // =======================================================
    setPreviewSale(newSale);
    setShowPreviewModal(true);
  };

  const handleDownloadInvoice = async () => {
    try {
      const invoiceElement = document.querySelector('#invoice-print-area .template-invoice');
      await downloadInvoiceTemplate(invoiceElement, previewSale.id);
      addToast('Invoice downloaded successfully.', 'success');
    } catch (err) {
      addToast(`Download failed: ${err.response?.data?.message || 'Unable to download invoice.'}`, 'error');
    }
  };

  // =========================================================
  // Component UI
  // =========================================================
  return (
    <div className="space-y-6">

      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#15566D]">
          Create New Bill
        </h1>

        <p className="text-sm text-slate-500 mt-1">
          Generate customer sales invoice instantly,
          adjust stock, and review invoice preview sheets.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

        {/* ===================================================
            LEFT SIDE
        =================================================== */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">

          {/* Customer Details */}
          <div className="space-y-4">

            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <User className="w-4 h-4 text-[#15566D]" />
              <span>Customer Details</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              {/* Invoice Date */}
              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Invoice Date
                </label>
                <input
                  type="date"
                  required
                  value={billDate}
                  onChange={(e) => setBillDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold"
                />
              </div>

              {/* Customer Name */}
              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Customer Name
                </label>

                <input
                  type="text"
                  required
                  placeholder="Enter name or select autocomplete"
                  value={customerName}
                  onChange={(e) =>
                    handleCustomerNameChange(
                      e.target.value
                    )
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold"
                  list="customers-list"
                />

                <datalist id="customers-list">
                  {customers.map((c) => (
                    <option
                      key={c.id}
                      value={c.name}
                    />
                  ))}
                </datalist>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Phone Number
                </label>

                <div className="relative">

                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 text-xs font-semibold select-none">
                    +91
                  </span>

                  <input
                    type="tel"
                    placeholder="98765 43210"
                    value={customerPhone}
                    onChange={(e) =>
                      setCustomerPhone(
                        e.target.value
                      )
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-3 py-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                  />

                </div>
              </div>

              {/* Address + GST */}
              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">

                {/* Address */}
                <div className="sm:col-span-2">

                  <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Billing Address
                  </label>

                  <div className="relative">

                    <span className="absolute top-3 left-3 text-slate-400">
                      <MapPin className="w-4 h-4" />
                    </span>

                    <input
                      type="text"
                      placeholder="Street, City, pincode"
                      value={customerAddress}
                      onChange={(e) =>
                        setCustomerAddress(
                          e.target.value
                        )
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />

                  </div>
                </div>

                {/* GST */}
                <div>

                  <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    GSTIN (Optional)
                  </label>

                  <input
                    type="text"
                    placeholder="33AAAAA1111A1Z1"
                    value={customerGST}
                    onChange={(e) =>
                      setCustomerGST(
                        e.target.value.toUpperCase()
                      )
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-mono"
                  />

                </div>

              </div>

            </div>
          </div>

          {/* =================================================
              PRODUCT ITEMS
          ================================================= */}
          <div className="space-y-4">

            <div className="flex items-center justify-between pb-2 border-b border-slate-100">

              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#15566D]" />
                <span>Line Items Selector</span>
              </h3>

              <button
                type="button"
                onClick={addRow}
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-[#15566D] text-2xs font-bold rounded-lg flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>

            </div>

            {/* Desktop Header */}
            <div className="hidden md:grid grid-cols-12 gap-3 text-2xs font-bold text-slate-400 uppercase tracking-wider px-2">

              <div className="col-span-5">
                Product
              </div>

              <div className="col-span-2">
                Quantity
              </div>

              <div className="col-span-2">
                Rate (₹)
              </div>

              <div className="col-span-2">
                Amount (₹)
              </div>

              <div className="col-span-1 text-center">
                Action
              </div>

            </div>

            {/* Rows */}
            <div className="space-y-3">

              {items.map((item, idx) => (

                <div
                  key={idx}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 md:p-0 bg-slate-50 md:bg-transparent rounded-xl md:rounded-none border border-slate-100 md:border-0 relative"
                >

                  {/* Product */}
                  <div className="col-span-1 md:col-span-5">

                    <label className="block md:hidden text-3xs font-extrabold text-slate-400 uppercase mb-1">
                      Product
                    </label>

                    <select
                      required
                      value={item.productCode}
                      onChange={(e) =>
                        handleItemProductChange(
                          idx,
                          e.target.value
                        )
                      }
                      className="w-full bg-white md:bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-semibold"
                    >

                      <option value="">
                        -- Choose Product --
                      </option>

                      {products.map((p) => (

                        <option
                          key={p.code}
                          value={p.code}
                        >
                          {p.name} (Stock: {p.stock})
                        </option>

                      ))}

                    </select>

                  </div>

                  {/* Quantity */}
                  <div className="col-span-1 md:col-span-2">

                    <label className="block md:hidden text-3xs font-extrabold text-slate-400 uppercase mb-1">
                      Quantity
                    </label>

                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="e.g. 500"
                      value={item.quantity}
                      onChange={(e) =>
                        handleItemQtyChange(
                          idx,
                          e.target.value
                        )
                      }
                      className="w-full bg-white md:bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold"
                    />

                  </div>

                  {/* Rate */}
                  <div className="col-span-1 md:col-span-2">

                    <label className="block md:hidden text-3xs font-extrabold text-slate-400 uppercase mb-1">
                      Rate (₹)
                    </label>

                    <input
                      type="number"
                      required
                      min="0"
                      step="any"
                      value={item.rate}
                      onChange={(e) =>
                        handleItemRateChange(
                          idx,
                          e.target.value
                        )
                      }
                      className="w-full bg-white md:bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold"
                    />

                  </div>

                  {/* Amount */}
                  <div className="col-span-1 md:col-span-2 flex items-center">

                    <label className="block md:hidden text-3xs font-extrabold text-slate-400 uppercase mr-2">
                      Amount:
                    </label>

                    <span className="text-xs font-extrabold text-slate-700">
                      {formatVal(item.amount)}
                    </span>

                  </div>

                  {/* Remove */}
                  <div className="col-span-1 md:col-span-1 flex items-center justify-end md:justify-center">

                    <button
                      type="button"
                      disabled={items.length === 1}
                      onClick={() =>
                        removeRow(idx)
                      }
                      className={`p-2 text-rose-500 hover:bg-rose-50 rounded-xl transition-colors md:absolute md:-right-2 ${items.length === 1
                        ? 'opacity-40 cursor-not-allowed text-slate-400'
                        : ''
                        }`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                  </div>

                </div>

              ))}

            </div>
          </div>

        </div>

        {/* ===================================================
            RIGHT SIDE
        =================================================== */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">

          {/* Transport */}
          <div className="space-y-4">

            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <Truck className="w-4 h-4 text-[#15566D]" />
              <span>Transport Cost</span>
            </h3>

            <div>

              <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Transport Charge (₹)
              </label>

              <div className="relative">

                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 text-xs font-bold select-none">
                  ₹
                </span>

                <input
                  type="number"
                  min="0"
                  value={transportCharge}
                  onChange={(e) =>
                    setTransportCharge(
                      e.target.value === ''
                        ? ''
                        : Math.max(
                          0,
                          Number(e.target.value)
                        )
                    )
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-bold"
                />

              </div>

              <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                This is added to the grand total on the invoice.
              </p>

            </div>

          </div>

          {/* Payment Summary */}
          <div className="space-y-4">

            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider pb-2 border-b border-slate-100">
              Payment Summary
            </h3>

            <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider">
              Invoice Payment Status
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
                className="mt-1.5 w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#15566D]/20 focus:border-[#15566D]"
              >
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>
            </label>

            <div className="space-y-2 text-xs font-medium text-slate-600">

              <div className="flex items-center justify-between">
                <span>Subtotal</span>

                <span className="font-bold text-slate-800">
                  {formatVal(subtotal)}
                </span>
              </div>

              <div className="flex items-center justify-between">

                <span>
                  Transport Charge
                </span>

                <span className="font-bold text-slate-800">
                  +{formatVal(
                    Number(transportCharge || 0)
                  )}
                </span>

              </div>

              <div className="h-px bg-slate-50 w-full my-2" />

              <div className="flex items-end justify-between font-black text-slate-800">

                <span className="text-xs uppercase tracking-wider text-slate-400">
                  Total
                </span>

                <span className="text-xl text-[#15566D]">
                  {formatVal(grandTotal)}
                </span>

              </div>

            </div>

          </div>

          {/* Save */}
          <div className="pt-2 space-y-2">

            <button
              onClick={handleSaveInvoice}
              className="w-full py-3.5 bg-[#15566D] hover:bg-[#0F4558] text-white font-extrabold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-colors uppercase tracking-wider"
            >
              <Save className="w-4 h-4" />
              <span>
                Save & Generate PDF
              </span>
            </button>

            <p className="text-[9px] text-slate-400 text-center">
              Calculations will be locked upon saving.
            </p>

          </div>

        </div>
      </div>

      {/* =====================================================
          INVOICE PREVIEW MODAL
      ===================================================== */}
      {showPreviewModal && previewSale && (

        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">

          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all my-8">

            {/* Modal Header */}
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 no-print">

              <div className="flex items-center gap-2">

                <FileText className="w-5 h-5 text-indigo-600" />

                <h3 className="font-extrabold text-slate-800 text-sm">
                  Invoice PDF Preview
                </h3>

              </div>

              <div className="flex items-center gap-2">

                {/* Print */}
                <button
                  onClick={handleDownloadInvoice}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold rounded-lg shadow-2xs hover:shadow-xs flex items-center gap-1 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Invoice</span>
                </button>

                {/* WhatsApp */}
                <button
                  onClick={() => {
                    addToast('WhatsApp message prepared from the invoice.', 'success');
                  }}
                  className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg flex items-center gap-1 transition-all"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </button>

                {/* Email */}
                <button
                  onClick={() => {
                    addToast('Email client opened with the invoice details.', 'success');
                  }}
                  className="px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold rounded-lg flex items-center gap-1 transition-all"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email</span>
                </button>

                {/* Close */}
                <button
                  onClick={() =>
                    setShowPreviewModal(false)
                  }
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 border border-slate-200 bg-white ml-2"
                >
                  <X className="w-4 h-4" />
                </button>

              </div>
            </div>

            {/* =================================================
                PRINT AREA
            ================================================= */}
            <div
              className="p-8 max-h-[70vh] overflow-y-auto"
              id="invoice-print-area"
            >

              <InvoiceTemplate sale={previewSale} settings={settings} formatVal={formatVal} />

              <div className="hidden space-y-8 max-w-2xl mx-auto bg-white text-slate-800 text-xs">

                {/* Invoice Header */}
                <div className="flex justify-between items-start gap-4">

                  {/* Company */}
                  <div>

                    <div className="flex items-center gap-2 mb-2">

                      <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-black tracking-wide text-xs">
                        SM
                      </div>

                      <h1 className="text-sm font-extrabold text-slate-900 leading-none">
                        {settings.companyName ||
                          'Sri Murugan Hallow Bricks'}
                      </h1>

                    </div>

                    <p className="text-[10px] text-slate-500 max-w-xs leading-relaxed">
                      {settings.companyAddress ||
                        'SF No. 124/2, Bypass Road, Namakkal, TN, 637001'}
                    </p>

                    <p className="text-[10px] text-slate-500 mt-1 font-semibold">
                      GSTIN:{' '}
                      {settings.companyGST ||
                        '33ABCDE1234F1Z0'}
                    </p>

                    <p className="text-[10px] text-slate-500">
                      Ph:{' '}
                      {settings.companyPhone ||
                        '+91 99440 12345'}{' '}
                      | Email:{' '}
                      {settings.companyEmail ||
                        'info@muruganhallowbricks.com'}
                    </p>

                  </div>

                  {/* Invoice Meta */}
                  <div className="text-right">

                    <h2 className="text-base font-black text-indigo-600 tracking-wider">
                      TAX INVOICE
                    </h2>

                    <div className="mt-4 space-y-1 text-[10px]">

                      <div className="flex justify-between gap-4">

                        <span className="text-slate-400 font-semibold">
                          Invoice No:
                        </span>

                        <span className="font-bold text-slate-800 font-mono">
                          {previewSale.id}
                        </span>

                      </div>

                      <div className="flex justify-between gap-4">

                        <span className="text-slate-400 font-semibold">
                          Date:
                        </span>

                        <span className="font-bold text-slate-800">
                          {previewSale.date}
                        </span>

                      </div>

                      <div className="flex justify-between gap-4">

                        <span className="text-slate-400 font-semibold">
                          Payment Status:
                        </span>

                        <span className="font-bold text-emerald-600">
                          PAID
                        </span>

                      </div>

                    </div>

                  </div>

                </div>

                <div className="h-px bg-slate-100 w-full" />

                {/* Bill To */}
                <div className="grid grid-cols-2 gap-4">

                  <div>

                    <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
                      Billed To
                    </h3>

                    <p className="font-bold text-slate-800 text-sm leading-normal">
                      {previewSale.customerName}
                    </p>

                    {previewSale.customerPhone && (
                      <p className="text-slate-500 mt-1">
                        Ph: +91 {previewSale.customerPhone}
                      </p>
                    )}

                    {previewSale.customerAddress && (
                      <p className="text-slate-500 mt-0.5 leading-relaxed max-w-xs">
                        {previewSale.customerAddress}
                      </p>
                    )}

                  </div>

                  {previewSale.customerGST && (
                    <div className="text-right">

                      <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">
                        Customer GSTIN
                      </h3>

                      <p className="font-mono font-bold text-slate-800 text-sm">
                        {previewSale.customerGST}
                      </p>

                    </div>
                  )}

                </div>

                {/* Invoice Table */}
                <div className="border border-slate-100 rounded-xl overflow-hidden">

                  <table className="w-full text-left border-collapse">

                    <thead>

                      <tr className="bg-slate-50 text-[10px] text-slate-500 font-extrabold uppercase border-b border-slate-100">

                        <th className="p-3">
                          S.No
                        </th>

                        <th className="p-3">
                          Product Description
                        </th>

                        <th className="p-3 text-right">
                          Qty
                        </th>

                        <th className="p-3 text-right">
                          Rate
                        </th>

                        <th className="p-3 text-right">
                          Amount
                        </th>

                      </tr>

                    </thead>

                    <tbody className="divide-y divide-slate-100">

                      {previewSale.items.map(
                        (item, idx) => (

                          <tr
                            key={idx}
                            className="hover:bg-slate-50/50"
                          >

                            <td className="p-3 text-slate-400 font-semibold">
                              {idx + 1}
                            </td>

                            <td className="p-3 font-semibold text-slate-700">
                              {item.productName}
                            </td>

                            <td className="p-3 text-right text-slate-600 font-bold">
                              {Number(
                                item.quantity
                              ).toLocaleString()}
                            </td>

                            <td className="p-3 text-right text-slate-600 font-bold">
                              {formatVal(item.rate)}
                            </td>

                            <td className="p-3 text-right text-slate-800 font-black">
                              {formatVal(item.amount)}
                            </td>

                          </tr>

                        )
                      )}

                    </tbody>

                  </table>

                </div>

                {/* Summary */}
                <div className="flex justify-end">

                  <div className="w-64 space-y-2 text-[10px] font-bold text-slate-500">

                    <div className="flex justify-between">

                      <span>
                        Subtotal
                      </span>

                      <span className="text-slate-800">
                        {formatVal(
                          previewSale.subtotal
                        )}
                      </span>

                    </div>

                    <div className="flex justify-between">

                      <span>
                        Transport Charge
                      </span>

                      <span className="text-slate-800">
                        +{formatVal(
                          previewSale.transportCharge
                        )}
                      </span>

                    </div>

                    <div className="h-px bg-slate-100 w-full" />

                    <div className="flex justify-between text-xs font-black text-slate-800">

                      <span className="uppercase text-slate-400 text-2xs">
                        Grand Total
                      </span>

                      <span className="text-indigo-600 text-sm font-black">
                        {formatVal(
                          previewSale.grandTotal
                        )}
                      </span>

                    </div>

                  </div>

                </div>

                <div className="h-px bg-slate-100 w-full" />

                {/* Footer */}
                <div className="flex justify-between items-end text-[9px] text-slate-400 leading-normal">

                  <div>

                    <h4 className="font-bold text-slate-600 mb-1">
                      Terms & Conditions:
                    </h4>

                    <p>
                      1. Goods once sold cannot be returned or exchanged.
                    </p>

                    <p>
                      2. Subject to Namakkal Jurisdiction.
                    </p>

                  </div>

                  <div className="text-right">

                    <p className="text-slate-500 mb-6 font-bold">
                      For{' '}
                      {settings.companyName ||
                        'Sri Murugan Hallow Bricks'}
                    </p>

                    <p className="border-t border-slate-200 pt-1 font-bold text-slate-600 inline-block px-4">
                      Authorized Signatory
                    </p>

                  </div>

                </div>

                <div className="text-center text-[10px] text-slate-400 font-bold pt-4">
                  {settings.footerMessage ||
                    'Thank you for your business. Quality is our identity.'}
                </div>

              </div>

            </div>

            {/* Bottom Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3 no-print">

              <button
                onClick={() =>
                  setShowPreviewModal(false)
                }
                className="px-4 py-2 border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-semibold rounded-xl"
              >
                Close Preview
              </button>

              <button
                onClick={() => {
                  setShowPreviewModal(false);
                  onNavigate('Sales');
                }}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm hover:shadow"
              >
                <span>
                  Go to Sales Log
                </span>

                <ArrowRight className="w-4 h-4" />
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}