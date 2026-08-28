import React, { useState } from 'react';
import {
  User,
  Search,
  X,
  MapPin,
  Phone,
  FileText,
  DollarSign,
  Calendar,
  AlertCircle,
  Plus
} from 'lucide-react';

export default function Customers({ state, updateState, addToast }) {
  const { customers, sales } = state;
  const [selectedCustId, setSelectedCustId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newGST, setNewGST] = useState('');
  const [newNotes, setNewNotes] = useState('');

  // Currency / formatting helper
  const formatRupee = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  const activeCustomer = customers.find(c => c.id === selectedCustId);

  // Filtered customer list
  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.phone.includes(searchQuery)
  );

  // Find sales history for active customer
  const getCustomerSalesHistory = (custName) => {
    return sales.filter(s => s.customerName.toLowerCase() === custName.toLowerCase());
  };

  const customerSales = activeCustomer ? getCustomerSalesHistory(activeCustomer.name) : [];

  // Add new customer action
  const handleAddCustomer = (e) => {
    e.preventDefault();

    if (!newName.trim()) {
      addToast('Please enter a customer name.', 'error');
      return;
    }

    const newCust = {
      id: `CUST-${Math.floor(100 + Math.random() * 900)}`,
      name: newName.trim(),
      phone: newPhone.trim() || 'N/A',
      address: newAddress.trim() || 'N/A',
      gstNumber: newGST.trim().toUpperCase() || '',
      totalPurchases: 0,
      lastPurchase: 'N/A',
      outstanding: 0,
      notes: newNotes.trim() || 'Manual entry'
    };

    updateState({
      customers: [...customers, newCust]
    });

    // Reset Form
    setNewName('');
    setNewPhone('');
    setNewAddress('');
    setNewGST('');
    setNewNotes('');
    setShowAddModal(false);

    addToast('Customer added successfully!', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Customer Directory</h1>
          <p className="text-sm text-slate-500 mt-1">Review customer profiles, check payment standing, and inspect sales history logs.</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Search bar */}
          <div className="relative flex-grow max-w-xs">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Search by name or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-3xs font-medium"
            />
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 bg-transparent text-[#35677A] border border-[#35677A] hover:bg-[#35677A] hover:text-white transition-colors duration-200 font-bold rounded-xl shadow-sm hover:shadow flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* Grid listing */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {filteredCustomers.map(cust => {
          const isSelected = selectedCustId === cust.id;
          return (
            <div
              key={cust.id}
              onClick={() => setSelectedCustId(cust.id)}
              className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${isSelected
                  ? 'bg-[#35677A] border-[#35677A] text-white shadow-lg shadow-[#35677A]/10'
                  : 'bg-white border-slate-100 hover:border-slate-300 text-slate-800 shadow-sm'
                }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-2xs">
                  <span className={`font-bold px-2 py-0.5 rounded-md ${isSelected ? 'bg-white text-[#35677A]' : 'bg-slate-50 text-slate-500'
                    }`}>
                    {cust.id}
                  </span>
                  <span className={`font-bold uppercase tracking-wider ${cust.outstanding > 0
                      ? 'text-rose-500'
                      : isSelected ? 'text-indigo-200' : 'text-slate-400'
                    }`}>
                    {cust.outstanding > 0 ? `Outstanding: ${formatRupee(cust.outstanding)}` : 'Clear Balance'}
                  </span>
                </div>

                <h3 className="text-sm font-bold mt-4 leading-snug truncate">{cust.name}</h3>

                <div className={`mt-3 flex items-center gap-1 text-2xs ${isSelected ? 'text-indigo-200' : 'text-slate-500'}`}>
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{cust.phone}</span>
                </div>
              </div>

              <div className="mt-6 space-y-2">
                <div className={`h-px w-full ${isSelected ? 'bg-indigo-500' : 'bg-slate-50'}`} />
                <div className="flex items-end justify-between text-2xs">
                  <span className={isSelected ? 'text-indigo-200' : 'text-slate-400'}>Total Orders</span>
                  <span className="text-sm font-black">{formatRupee(cust.totalPurchases)}</span>
                </div>
              </div>
            </div>
          );
        })}
        {filteredCustomers.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white border border-slate-100 rounded-2xl text-xs italic">
            No customers found matching your search.
          </div>
        )}
      </div>

      {/* Customer details Panel */}
      {selectedCustId && activeCustomer ? (
        <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden transition-all duration-300">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
            <div>
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <span>{activeCustomer.name} Profile</span>
                <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md">
                  {activeCustomer.id}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Comprehensive contact card, billing history, and GST details.</p>
            </div>

            <button
              onClick={() => setSelectedCustId(null)}
              className="p-2 text-slate-400 hover:text-slate-600 bg-white border border-slate-200 rounded-xl self-start sm:self-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">

            {/* Profile Info Sheet */}
            <div className="lg:col-span-1 space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Contact Card</h3>

              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-4 text-xs">
                <div>
                  <span className="text-2xs text-slate-450 block font-bold uppercase mb-1">Phone</span>
                  <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                    <Phone className="w-4 h-4 text-indigo-500" />
                    <span>+91 {activeCustomer.phone}</span>
                  </div>
                </div>

                <div>
                  <span className="text-2xs text-slate-450 block font-bold uppercase mb-1">Address</span>
                  <div className="flex items-start gap-1.5 text-slate-600 font-semibold leading-relaxed">
                    <MapPin className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
                    <span>{activeCustomer.address}</span>
                  </div>
                </div>

                {activeCustomer.gstNumber && (
                  <div>
                    <span className="text-2xs text-slate-450 block font-bold uppercase mb-1">GSTIN Registry</span>
                    <p className="font-mono font-bold text-slate-800 bg-white border border-slate-150 p-1.5 rounded text-center">
                      {activeCustomer.gstNumber}
                    </p>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-150">
                  <span className="text-2xs text-slate-450 block font-bold uppercase mb-1">Profile Notes</span>
                  <p className="text-slate-500 italic leading-relaxed">{activeCustomer.notes}</p>
                </div>
              </div>
            </div>

            {/* Billing Ledger timeline */}
            <div className="lg:col-span-3 space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-indigo-650" />
                <span>Sales Billing logs</span>
              </h3>

              <div className="overflow-x-auto border border-slate-50 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-100">
                      <th className="p-3">Date</th>
                      <th className="p-3">Invoice No</th>
                      <th className="p-3">Products Sold</th>
                      <th className="p-3 text-right">Transport</th>
                      <th className="p-3 text-right">Grand Total</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {customerSales.map(sale => (
                      <tr key={sale.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 text-slate-505">{sale.date}</td>
                        <td className="p-3 font-bold text-slate-800 font-mono">{sale.id}</td>
                        <td className="p-3 text-slate-600 font-medium truncate max-w-xs">
                          {sale.items.map(i => `${i.productName.replace(' Solid Block', '').replace(' Well Ring', '')} (x${i.quantity})`).join(', ')}
                        </td>
                        <td className="p-3 text-right font-medium text-slate-500">{formatRupee(sale.transportCharge)}</td>
                        <td className="p-3 text-right font-black text-slate-850">{formatRupee(sale.grandTotal)}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-3xs font-extrabold uppercase ${sale.status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-650'
                            }`}>
                            {sale.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {customerSales.length === 0 && (
                      <tr>
                        <td colSpan="6" className="p-8 text-center text-slate-400 italic">
                          No invoices generated for this customer yet.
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
          <User className="w-8 h-8 text-slate-300 mb-2" />
          <span>Click on any customer profile card above to inspect contact information, GST numbers, outstanding debts, and history tables.</span>
        </div>
      )}

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden transform transition-all">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-slate-800 text-sm">Add New Customer</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomer} className="p-6 space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ABC Constructions"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  GST Number (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 33AAAAA1111A1Z1"
                  value={newGST}
                  onChange={(e) => setNewGST(e.target.value.toUpperCase())}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-mono"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Billing Address
                </label>
                <input
                  type="text"
                  placeholder="e.g. 12, bypass road, Salem"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Additional Notes
                </label>
                <textarea
                  placeholder="Additional delivery instructions, payment term details, etc."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 h-20"
                />
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 border border-slate-200 text-slate-500 hover:bg-slate-50 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
