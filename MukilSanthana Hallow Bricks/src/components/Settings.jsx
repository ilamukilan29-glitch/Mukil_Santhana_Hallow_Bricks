import React, { useEffect, useState } from 'react';
import {
  Settings as SettingsIcon,
  Building,
  FileText,
  Tag,
  Lock,
  Save,
  Plus,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { authAPI } from '../services/api';

export default function Settings({ state, updateState, addToast }) {
  const { settings, products } = state;
  const [activePanel, setActivePanel] = useState('company'); // 'company' | 'invoice' | 'products' | 'user'

  // Company states
  const [compName, setCompName] = useState(settings.companyName || '');
  const [compAddress, setCompAddress] = useState(settings.companyAddress || '');
  const [compPhone, setCompPhone] = useState(settings.companyPhone || '');
  const [compEmail, setCompEmail] = useState(settings.companyEmail || '');
  const [compGST, setCompGST] = useState(settings.companyGST || '');

  // Invoice states
  const [invPrefix, setInvPrefix] = useState(settings.invoicePrefix || '');
  const [defTransport, setDefTransport] = useState(settings.defaultTransportCharge || 0);
  const [footerMsg, setFooterMsg] = useState(settings.footerMessage || '');

  // User credential states
  const [username, setUsername] = useState(settings.username || 'admin');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Product settings list state
  const [localProducts, setLocalProducts] = useState(products);

  useEffect(() => {
    setLocalProducts(products);
  }, [products]);

  useEffect(() => {
    setCompName(settings.companyName || '');
    setCompAddress(settings.companyAddress || '');
    setCompPhone(settings.companyPhone || '');
    setCompEmail(settings.companyEmail || '');
    setCompGST(settings.companyGST || '');
    setInvPrefix(settings.invoicePrefix || '');
    setDefTransport(settings.defaultTransportCharge || 0);
    setFooterMsg(settings.footerMessage || '');
    setUsername(localStorage.getItem('username') || settings.username || '');
  }, [settings]);

  // Save Company settings
  const handleSaveCompany = async (e) => {
    e.preventDefault();
    const updatedSettings = {
      ...settings,
      companyName: compName.trim(),
      companyAddress: compAddress.trim(),
      companyPhone: compPhone.trim(),
      companyEmail: compEmail.trim()
    };

    await updateState({ settings: updatedSettings });
  };

  // Save Invoice Settings
  const handleSaveInvoiceSettings = async (e) => {
    e.preventDefault();
    const updatedSettings = {
      ...settings,
      invoicePrefix: invPrefix.trim(),
      defaultTransportCharge: Number(defTransport),
      footerMessage: footerMsg.trim()
    };

    await updateState({ settings: updatedSettings });
  };

  // Save Product price and threshold edits
  const handleSaveProductSettings = async (e) => {
    e.preventDefault();

    // Check validation
    const invalid = localProducts.some(p => isNaN(p.price) || p.price <= 0 || isNaN(p.minStock) || p.minStock < 0);
    if (invalid) {
      addToast('Please check that all products have a valid price (greater than 0) and valid minimum stock (0 or greater).', 'error');
      return;
    }

    await updateState({ products: localProducts });
  };

  // Update item rate/minstock on cell edit
  const handleProductLocalChange = (code, field, value) => {
    const updated = localProducts.map(p => {
      if (p.code === code) {
        return {
          ...p,
          [field]: value === '' ? '' : Number(value)
        };
      }
      return p;
    });
    setLocalProducts(updated);
  };

  // Reset Credentials
  const handleSaveCredentials = async (e) => {
    e.preventDefault();

    if (!newPassword.trim()) {
      addToast('New password cannot be empty.', 'error');
      return;
    }

    try {
      await authAPI.changePassword(currentPassword, newPassword.trim());
      setCurrentPassword('');
      setNewPassword('');
      addToast('Password changed successfully. Please log in again.', 'success');
    } catch (err) {
      addToast(`API Error${err.response?.status ? ` (${err.response.status})` : ''}: ${err.response?.data?.message || 'Failed to change password.'}`, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">System Configuration</h1>
        <p className="text-sm text-slate-500 mt-1">Configure company profiles, adjust item rates, set stock limits, and manage login keys.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Side: Navigation Links */}
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-1">
          <button
            onClick={() => setActivePanel('company')}
            className={`w-full p-3 text-left rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activePanel === 'company'
              ? 'bg-indigo-50 text-indigo-650'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
          >
            <Building className="w-4.5 h-4.5" />
            <span>Company Information</span>
          </button>
          <button
            onClick={() => setActivePanel('invoice')}
            className={`w-full p-3 text-left rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activePanel === 'invoice'
              ? 'bg-indigo-50 text-indigo-650'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
          >
            <FileText className="w-4.5 h-4.5" />
            <span>Invoice Settings</span>
          </button>
          <button
            onClick={() => setActivePanel('products')}
            className={`w-full p-3 text-left rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activePanel === 'products'
              ? 'bg-indigo-50 text-indigo-650'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
          >
            <Tag className="w-4.5 h-4.5" />
            <span>Product Catalog Pricing</span>
          </button>
          <button
            onClick={() => setActivePanel('user')}
            className={`w-full p-3 text-left rounded-xl text-xs font-bold flex items-center gap-2.5 transition-all ${activePanel === 'user'
              ? 'bg-indigo-50 text-indigo-650'
              : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'
              }`}
          >
            <Lock className="w-4.5 h-4.5" />
            <span>User Credentials</span>
          </button>
        </div>

        {/* Right Side: Active configuration panel */}
        <div className="lg:col-span-3 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">

          {/* 1. COMPANY INFORMATION */}
          {activePanel === 'company' && (
            <div className="space-y-4">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 pb-2 border-b border-slate-100">
                <Building className="w-5 h-5 text-indigo-600" />
                <span>Company Contact Card Details</span>
              </h3>

              <form onSubmit={handleSaveCompany} className="space-y-4 text-xs font-semibold">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Company Name
                    </label>
                    <input
                      type="text"
                      required
                      value={compName}
                      onChange={(e) => setCompName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none"
                    />
                  </div>

                  {/* GST Registration removed */}

                  <div>
                    <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      required
                      value={compPhone}
                      onChange={(e) => setCompPhone(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={compEmail}
                      onChange={(e) => setCompEmail(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Billing Address (Office/Factory location)
                    </label>
                    <input
                      type="text"
                      required
                      value={compAddress}
                      onChange={(e) => setCompAddress(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-[#29525F] hover:bg-[#35677A] text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-sm"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Company Settings</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 2. INVOICE PREFERENCES */}
          {activePanel === 'invoice' && (
            <div className="space-y-4">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 pb-2 border-b border-slate-100">
                <FileText className="w-5 h-5 text-indigo-600" />
                <span>Invoice Prefix & Defaults</span>
              </h3>

              <form onSubmit={handleSaveInvoiceSettings} className="space-y-4 text-xs font-semibold">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Invoice Code Prefix
                    </label>
                    <input
                      type="text"
                      required
                      value={invPrefix}
                      onChange={(e) => setInvPrefix(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 font-mono focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Default Transport Charge (₹)
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={defTransport}
                      onChange={(e) => setDefTransport(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none font-bold"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                      Invoice Footer Thank You Message
                    </label>
                    <input
                      type="text"
                      required
                      value={footerMsg}
                      onChange={(e) => setFooterMsg(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-705 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-[#29525F] hover:bg-[#35677A] text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-sm"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Preferences</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 3. PRODUCT SPECIFICATIONS TABLE */}
          {activePanel === 'products' && (
            <div className="space-y-4">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 pb-2 border-b border-slate-100">
                <Tag className="w-5 h-5 text-indigo-600" />
                <span>Adjust Prices and Threshold Alerts</span>
              </h3>

              <p className="text-2xs text-slate-405 leading-normal">
                Adjust wholesale selling rates and low stock warning triggers. Changes immediately affect new invoice line calculations.
              </p>

              <form onSubmit={handleSaveProductSettings} className="space-y-4">
                <div className="overflow-x-auto border border-slate-50 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-450 font-bold uppercase border-b border-slate-100">
                        <th className="p-3">Product Name</th>
                        <th className="p-3">Code</th>
                        <th className="p-3">Rate (₹ / Piece)</th>
                        <th className="p-3">Safety Min Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {localProducts.map(p => (
                        <tr key={p.code}>
                          <td className="p-3 font-bold text-slate-700">{p.name}</td>
                          <td className="p-3 text-slate-400 font-mono">{p.code}</td>
                          <td className="p-3">
                            <input
                              type="number"
                              required
                              min="0.1"
                              step="any"
                              value={p.price}
                              onChange={(e) => handleProductLocalChange(p.code, 'price', e.target.value)}
                              className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 w-24 text-slate-700 font-bold text-xs"
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="number"
                              required
                              min="0"
                              value={p.minStock}
                              onChange={(e) => handleProductLocalChange(p.code, 'minStock', e.target.value)}
                              className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 w-24 text-slate-700 font-bold text-xs"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-[#29525F] hover:bg-[#35677A] text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-sm"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Catalog Prices</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 4. USER PASSWORDS CREDENTIALS */}
          {activePanel === 'user' && (
            <div className="space-y-4">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 pb-2 border-b border-slate-100">
                <Lock className="w-5 h-5 text-indigo-600" />
                <span>Modify Dashboard Password</span>
              </h3>

              <form onSubmit={handleSaveCredentials} className="space-y-4 text-xs font-semibold max-w-sm">
                <div>
                  <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Username (read-only)
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    readOnly
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl p-3 text-xs text-slate-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2.5  text-white bg-[#29525F]  hover:bg-[#35677A] hover:text-white transition-colors duration-200 font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-sm"
                  >
                    <Save className="w-4 h-4" />
                    <span>Reset Access Credentials</span>
                  </button>
                </div>
              </form>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
