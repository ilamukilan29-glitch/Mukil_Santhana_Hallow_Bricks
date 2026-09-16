import React, { useState, useEffect } from 'react';
import {
  Menu,
  X,
  Bell,
  LogOut,
  LayoutDashboard,
  Layers,
  Package,
  ClipboardList,
  BookOpen,
  Receipt,
  ShoppingCart,
  DollarSign,
  Users,
  BarChart3,
  Settings as SettingsIcon,
  Search,
  User,
  Eye,
  EyeOff,
  Lock,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Info
} from 'lucide-react';
import './App.css';
import API, { authAPI, productsAPI, rawMaterialsAPI, purchasesAPI, productionAPI, recipesAPI, customersAPI, salesAPI, expensesAPI, expenseCategoriesAPI, settingsAPI } from './services/api';

// Import components
import Dashboard from './components/Dashboard';
import RawMaterials from './components/RawMaterials';
import Products from './components/Products';
import Production from './components/Production';
import RecipeManagement from './components/RecipeManagement';
import Billing from './components/Billing';
import Sales from './components/Sales';
import Expenses from './components/Expenses';
import Customers from './components/Customers';
import Reports from './components/Reports';
import Settings from './components/Settings';

const EMPTY_DB_STATE = {
  products: [],
  rawMaterials: [],
  sales: [],
  expenses: [],
  expenseCategories: [],
  recipeLines: [],
  recipes: [],
  productionHistory: [],
  rawMaterialHistory: [],
  customers: [],
  settings: {}
};

function Toast({ toast, onRemove }) {
  const styles = {
    success: {
      wrapper: 'bg-white border border-emerald-200 text-slate-800 shadow-sm',
      icon: <CheckCircle className="w-5 h-5 text-emerald-600" />
    },
    error: {
      wrapper: 'bg-white border border-red-200 text-slate-800 shadow-sm',
      icon: <XCircle className="w-5 h-5 text-red-600" />
    },
    warning: {
      wrapper: 'bg-white border border-amber-200 text-slate-800 shadow-sm',
      icon: <AlertTriangle className="w-5 h-5 text-amber-600" />
    },
    info: {
      wrapper: 'bg-white border border-blue-200 text-slate-800 shadow-sm',
      icon: <Info className="w-5 h-5 text-blue-600" />
    }
  }[toast.type] || {
    wrapper: 'bg-white border border-slate-200 text-slate-800 shadow-sm',
    icon: <Info className="w-5 h-5 text-slate-500" />
  };

  return (
    <div className={`custom-toast p-4 rounded-xl flex items-start gap-3 ${styles.wrapper}`}>
      <div className="shrink-0 mt-0.5">{styles.icon}</div>
      <div className="flex-1">
        <p className="text-xs font-semibold">{toast.message}</p>
      </div>
      <button
        type="button"
        onClick={() => onRemove(toast.id)}
        aria-label="Dismiss notification"
        className="shrink-0 p-0.5 opacity-50 hover:opacity-100 transition-opacity"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

function App() {
  // Authentication Guard
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return !!(localStorage.getItem('token') || sessionStorage.getItem('token'));
  });

  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // App routing
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Dynamic invoice detail router helper
  const [invoiceToView, setInvoiceToView] = useState(null);

  // Logout modal state
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Toast System
  const [toasts, setToasts] = useState([]);

  // Database state (starts with empty placeholders, loads from server)
  const [dbState, setDbState] = useState(EMPTY_DB_STATE);

  const formatApiDate = (value) => {
    if (!value) return '';
    const [year, month, day] = String(value).split('-');
    return day && month && year ? `${day}-${month}-${year}` : value;
  };

  const toApiDate = (value) => {
    const [day, month, year] = String(value || '').split('-');
    return year && month && day ? `${year}-${month}-${day}` : value;
  };

  // Load all data from Spring Boot REST API
  const loadData = async () => {
    try {
      const results = await Promise.allSettled([
        productsAPI.getAll(),
        rawMaterialsAPI.getAll(),
        salesAPI.getAll(),
        expensesAPI.getAll(),
        expenseCategoriesAPI.getAll(),
        recipesAPI.getAll(true),
        productionAPI.getAll(),
        customersAPI.getAll(),
        purchasesAPI.getAll(),
        settingsAPI.get()
      ]);

      const getResult = (index, fallback) => results[index].status === 'fulfilled' ? results[index].value : fallback;
      const prods = getResult(0, []);
      const raw = getResult(1, []);
      const salesList = getResult(2, []);
      const exp = getResult(3, []);
      const expenseCategories = getResult(4, []);
      const recipeLines = getResult(5, []);
      const prodHist = getResult(6, dbState.productionHistory);
      const cust = getResult(7, []);
      const purchases = getResult(8, []);
      const coSettings = getResult(9, {});

      // Fetch stock amounts from transaction ledger endpoint
      let stock = [];
      try {
        const stockRes = await API.get('/reports/stock');
        stock = Array.isArray(stockRes.data) ? stockRes.data : [];
      } catch (stockError) {
        console.warn('Stock report unavailable; catalog data will still be shown:', stockError);
      }

      const mappedProducts = prods.map(p => {
        const match = stock.find(s => s.code === p.productCode);
        return {
          id: p.id,
          code: p.productCode,
          name: p.name,
          category: p.category,
          unit: p.unit,
          price: p.sellingPrice,
          minStock: p.minimumStock,
          stock: match ? match.stock : 0
        };
      });

      const mappedRaw = raw.map(rm => {
        const match = stock.find(s => s.code === rm.code);
        return {
          id: rm.id,
          code: rm.code,
          name: rm.name,
          unit: rm.unit,
          minStock: rm.minimumStock,
          stock: match ? match.stock : 0
        };
      });

      const mappedSales = salesList.map(s => ({
        id: s.id,
        date: formatApiDate(s.date),
        customerName: s.customerName,
        customerPhone: s.customerPhone,
        customerAddress: s.customerAddress,
        items: s.items.map(item => ({
          productCode: item.productCode,
          productName: item.productName,
          quantity: item.quantity,
          rate: item.rate,
          amount: item.amount
        })),
        subtotal: s.subtotal,
        transportCharge: s.transportCharge,
        grandTotal: s.grandTotal,
        status: s.status
      }));

      const mappedExpenses = exp.map(e => ({
        id: e.id,
        date: formatApiDate(e.date),
        category: e.category,
        amount: e.amount,
        description: e.description
      }));

      const mappedExpenseCategories = expenseCategories.map(category => ({
        id: category.id,
        name: category.name,
        color: category.color
      }));

      const mappedRecipeLines = recipeLines.flatMap(recipe => {
        const blocks = Number(recipe.blocksPerCementPack);
        const packs = Number(recipe.cementQuantityPerPack);
        return [
          { productCode: recipe.productCode, materialCode: 'cement', quantityPerUnit: packs / blocks },
          { productCode: recipe.productCode, materialCode: 'chips', quantityPerUnit: Number(recipe.stoneChipsPerPack) / blocks },
          { productCode: recipe.productCode, materialCode: 'dust', quantityPerUnit: Number(recipe.stoneDustPerPack) / blocks }
        ];
      });

      const mappedProduction = prodHist.map(pr => ({
        id: pr.id,
        date: formatApiDate(pr.date),
        productCode: pr.productCode || pr.product?.productCode,
        productName: pr.productName || pr.product?.name,
        quantity: pr.quantity,
        notes: pr.notes,
        usages: (pr.usages || []).map(usage => ({
          materialCode: usage.materialCode,
          materialName: usage.materialName,
          quantity: Number(usage.quantity),
          unit: usage.unit
        }))
      }));

      const productionUsageHistory = prodHist.flatMap(pr =>
        (pr.usages || []).map((usage, index) => ({
          id: `TR-${pr.id}-${index + 1}`,
          date: formatApiDate(pr.date),
          materialCode: usage.materialCode,
          materialName: usage.materialName,
          type: 'Production Usage',
          qty: Number(usage.quantity),
          unit: usage.unit,
          reference: pr.id
        }))
      );

      const mappedCustomers = cust.map(c => {
        const custSales = mappedSales.filter(s => s.customerName.toLowerCase() === c.name.toLowerCase() && s.status !== 'Void');
        const tot = custSales.reduce((acc, curr) => acc + curr.grandTotal, 0);
        return {
          id: String(c.id),
          name: c.name,
          phone: c.phone || 'N/A',
          address: c.address || 'N/A',
          totalPurchases: tot,
          lastPurchase: custSales.length > 0 ? custSales[0].date : 'N/A',
          outstanding: 0,
          notes: c.notes || ''
        };
      });

      const mappedRawHistory = purchases.flatMap(purchase => (purchase.items || []).map(item => ({
        id: `PUR-${purchase.id}-${item.id}`,
        date: formatApiDate(purchase.purchaseDate),
        materialCode: item.materialCode,
        materialName: item.materialName,
        type: 'Purchase',
        qty: Number(item.quantity),
        rate: Number(item.rate || 0),
        unit: item.materialUnit,
        reference: `PUR-${purchase.id}`
      })));

      setDbState({
        products: mappedProducts,
        rawMaterials: mappedRaw,
        sales: mappedSales,
        expenses: mappedExpenses,
        expenseCategories: mappedExpenseCategories,
        recipeLines: mappedRecipeLines,
        recipes: recipeLines,
        productionHistory: mappedProduction,
        rawMaterialHistory: [...productionUsageHistory, ...mappedRawHistory],
        customers: mappedCustomers,
        settings: {
          companyName: coSettings.companyName,
          companyAddress: coSettings.companyAddress,
          companyPhone: coSettings.companyPhone,
          companyPhoneSecondary: coSettings.companyPhoneSecondary,
          companyEmail: coSettings.companyEmail,
          invoicePrefix: coSettings.invoicePrefix,
          defaultTransportCharge: coSettings.defaultTransportCharge,
          footerMessage: coSettings.footerMessage
        }
      });

      const failedRequests = results.filter(result => result.status === 'rejected').length;
      if (failedRequests > 0) {
        addToast(`${failedRequests} data section${failedRequests === 1 ? '' : 's'} could not be loaded. Available data is still shown.`, 'warning');
      }
    } catch (err) {
      console.error('Failed to load data from backend:', err);
    }
  };

  // Load data when login state becomes true
  useEffect(() => {
    if (isLoggedIn) {
      loadData();
    }
  }, [isLoggedIn]);

  // Sync state changes with Spring Boot REST endpoints
  const updateDbState = async (newFields) => {
    const changedPaymentSale = newFields.sales?.find(sale => {
      const previousSale = dbState.sales.find(existing => existing.id === sale.id);
      return previousSale && previousSale.status !== sale.status
        && (sale.status === 'Paid' || sale.status === 'Pending');
    });
    if (changedPaymentSale) {
      try {
        await salesAPI.updatePaymentStatus(changedPaymentSale.id, changedPaymentSale.status);
        await loadData();
        return true;
      } catch (err) {
        addToast(`API Error: ${err.response?.data?.message || 'Failed to update payment status.'}`, 'error');
        await loadData();
        return false;
      }
    }

    // 1. If it adds a sale
    if (newFields.sales && newFields.sales.length > dbState.sales.length) {
      const addedSale = newFields.sales[0];
      try {
        await salesAPI.create({
          date: toApiDate(addedSale.date),
          customerName: addedSale.customerName,
          customerPhone: addedSale.customerPhone,
          customerAddress: addedSale.customerAddress,
          items: addedSale.items.map(it => ({
            productCode: it.productCode,
            quantity: Number(it.quantity),
            rate: Number(it.rate)
          })),
          transportCharge: Number(addedSale.transportCharge),
          status: addedSale.status === 'Pending' ? 'Pending' : 'Paid'
        });
        addToast('Invoice saved successfully to database!', 'success');
        setDbState(prev => ({ ...prev, ...newFields }));
        await loadData();
        return true;
      } catch (err) {
        const errMsg = err.response?.data?.message || 'Database error occurred';
        addToast('API Error: ' + errMsg, 'error');
        await loadData();
        return false;
      }
    }

    // 2. If it adds an expense
    if (newFields.expenses && newFields.expenses.length > dbState.expenses.length) {
      const addedExp = newFields.expenses[0];
      try {
        await expensesAPI.create({
          date: toApiDate(addedExp.date),
          category: addedExp.category,
          amount: Number(addedExp.amount),
          description: addedExp.description
        });
        addToast('Expense logged successfully!', 'success');
        await loadData();
        return true;
      } catch (err) {
        addToast(`API Error: ${err.response?.data?.message || 'Failed to save expense.'}`, 'error');
        await loadData();
        return false;
      }
    }

    // 3. If it adds a production run
    if (newFields.productionHistory && newFields.productionHistory.length > dbState.productionHistory.length) {
      const addedProd = newFields.productionHistory[0];
      try {
        const estimate = await productionAPI.getRecipeEstimate(
          addedProd.productCode,
          addedProd.calculationMode || 'TARGET_BLOCKS',
          addedProd.calculationMode === 'CEMENT_PACKS' ? addedProd.cementPacks : addedProd.quantity
        );
        const usagesList = Object.keys(estimate).map(k => ({ materialCode: k, quantity: estimate[k] }));

        await productionAPI.create({
          date: toApiDate(addedProd.date),
          productCode: addedProd.productCode,
          quantity: Number(addedProd.quantity),
          calculationMode: addedProd.calculationMode || 'TARGET_BLOCKS',
          cementPacks: addedProd.cementPacks ? Number(addedProd.cementPacks) : null,
          notes: addedProd.notes,
          usages: usagesList
        });
        addToast('Production logged successfully to database!', 'success');
        setDbState(prev => ({ ...prev, ...newFields }));
        await loadData();
        return true;
      } catch (err) {
        const errMsg = err.response?.data?.message || 'Database error occurred';
        addToast('API Error: ' + errMsg, 'error');
        await loadData();
        return false;
      }
    }

    // 4. If it adds a customer
    if (newFields.customers && newFields.customers.length > dbState.customers.length) {
      const addedCustomer = newFields.customers[0];
      try {
        await customersAPI.create({
          name: addedCustomer.name,
          phone: addedCustomer.phone === 'N/A' ? null : addedCustomer.phone,
          address: addedCustomer.address === 'N/A' ? null : addedCustomer.address,
          notes: addedCustomer.notes,
          active: true
        });
        addToast('Customer saved successfully!', 'success');
        await loadData();
        return;
      } catch (err) {
        addToast(`API Error: ${err.response?.data?.message || 'Failed to save customer.'}`, 'error');
        return;
      }
    }

    // 5. If it updates product settings
    if (newFields.products) {
      try {
        await Promise.all(newFields.products.map(product => {
          const payload = {
            productCode: product.code,
            name: product.name,
            category: product.category,
            unit: product.unit || 'Piece',
            sellingPrice: Number(product.price),
            minimumStock: Number(product.minStock),
            active: true
          };
          return product.id ? productsAPI.update(product.id, payload) : productsAPI.create(payload);
        }));
        addToast(newFields.products.some(product => !product.id)
          ? 'Product added successfully to database!'
          : 'Product settings saved successfully!', 'success');
        await loadData();
        return;
      } catch (err) {
        addToast(`API Error: ${err.response?.data?.message || 'Failed to update products.'}`, 'error');
        return;
      }
    }

    // 5b. If it adds a raw material catalog item
    if (newFields.rawMaterials?.some(material => !material.id)) {
      try {
        await Promise.all(newFields.rawMaterials
          .filter(material => !material.id)
          .map(material => rawMaterialsAPI.create({
            code: material.code,
            name: material.name,
            unit: material.unit,
            minimumStock: Number(material.minStock),
            active: true
          })));
        addToast('Raw material added successfully to database!', 'success');
        await loadData();
        return;
      } catch (err) {
        addToast(`API Error: ${err.response?.data?.message || 'Failed to add raw material.'}`, 'error');
        return;
      }
    }

    // 6. If it adds raw material purchases
    if (newFields.rawMaterialHistory && newFields.rawMaterialHistory.length > dbState.rawMaterialHistory.length) {
      const addedPur = newFields.rawMaterialHistory[0];
      if (addedPur.type === 'Purchase') {
        try {
          await purchasesAPI.create({
            purchaseDate: toApiDate(addedPur.date),
            notes: addedPur.reference || 'Manual Purchase entry',
            items: [{
              materialCode: addedPur.materialCode,
              quantity: Number(addedPur.qty),
              rate: Number(addedPur.rate || 100)
            }]
          });
          addToast('Purchase logged successfully to database!', 'success');
          loadData();
          return;
        } catch (err) {
          addToast('API Error: Failed to log purchase.', 'error');
          return;
        }
      }
    }

    // 7. If it updates settings
    if (newFields.settings) {
      try {
        await settingsAPI.update(newFields.settings);
        addToast('Settings updated successfully in database!', 'success');
        await loadData();
        return;
      } catch (err) {
        const status = err.response?.status;
        const message = err.response?.data?.message || err.message || 'Unknown server error';
        addToast(`API Error${status ? ` (${status})` : ''}: ${message}`, 'error');
        return;
      }
    }

    // 9. If it cancels/voids a sale
    const voidSale = newFields.sales?.find(s => s.status === 'Void' && dbState.sales.find(os => os.id === s.id && os.status !== 'Void'));
    if (voidSale) {
      try {
        await salesAPI.cancel(voidSale.id);
        addToast('Invoice voided successfully in database!', 'success');
        loadData();
        return;
      } catch (err) {
        addToast('API Error: Failed to void invoice.', 'error');
        return;
      }
    }

    // Default fallback
    setDbState(prev => ({ ...prev, ...newFields }));
  };

  const clearPurchaseLogs = async () => {
    try {
      await purchasesAPI.clearAll();
      addToast('All raw-material purchase logs cleared.', 'success');
      await loadData();
    } catch (err) {
      addToast(`API Error: ${err.response?.data?.message || 'Failed to clear purchase logs.'}`, 'error');
    }
  };

  const addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Login handler using backend JWT Rest API
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (isLoggingIn) return;

    setIsLoggingIn(true);
    try {
      await authAPI.login(loginUser.trim(), loginPass, rememberMe);
      setIsLoggedIn(true);
      addToast('Welcome back, logged in successfully!', 'success');
    } catch (err) {
      const status = err.response?.status;
      const errMsg = status === 401
        ? 'The username or password is incorrect. Please check both fields and try again.'
        : status === 400
          ? err.response?.data?.message || 'Enter both your username and password to continue.'
          : 'The login service is unavailable. Make sure the backend is running, then try again.';
      addToast(errMsg, 'error');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Logout handler
  const handleLogout = async () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    await authAPI.logout();
    setIsLoggedIn(false);
    setLoginPass('');
    addToast('Logged out successfully.', 'info');
  };

  // Live stock alarms checks
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const notices = [];
    dbState.rawMaterials.forEach(rm => {
      if (rm.stock <= rm.minStock) {
        notices.push({
          id: `low-rm-${rm.code}`,
          title: `Low Raw Material Stock`,
          desc: `${rm.name} has only ${rm.stock} ${rm.unit} remaining.`,
          type: 'warning'
        });
      }
    });

    dbState.products.forEach(p => {
      if (p.stock <= p.minStock) {
        notices.push({
          id: `low-p-${p.code}`,
          title: `Low Product Stock Alert`,
          desc: `${p.name} has only ${p.stock.toLocaleString()} pcs remaining.`,
          type: 'warning'
        });
      }
    });

    setNotifications(notices);
  }, [dbState.rawMaterials, dbState.products]);

  // Dynamic invoice helper view handler
  const triggerViewInvoice = (saleObj) => {
    setInvoiceToView(saleObj);
    setActiveTab('Sales');
  };

  // Nav side links
  const NAV_ITEMS = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Raw Materials', icon: Layers },
    { name: 'Products', icon: Package },
    { name: 'Production', icon: ClipboardList },
    { name: 'Recipes', icon: BookOpen },
    { name: 'Billing', icon: ShoppingCart },
    { name: 'Sales', icon: Receipt },
    { name: 'Expenses', icon: DollarSign },
    { name: 'Customers', icon: Users },
    { name: 'Reports', icon: BarChart3 },
    { name: 'Settings', icon: SettingsIcon }
  ];

  // LOGIN SCREEN
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4 relative overflow-hidden select-none">

        {/* Login feedback remains visible before the authenticated layout mounts. */}
        <div className="fixed top-4 right-4 z-50 space-y-2.5 max-w-sm w-[calc(100%-2rem)] no-print">
          {toasts.map(toast => (
            <Toast key={toast.id} toast={toast} onRemove={removeToast} />
          ))}
        </div>

        <div className="w-full max-w-md relative z-10">
          <div className="bg-white/70 backdrop-blur-xl rounded-[28px] border border-[#1d4d5b]/10 shadow-[0_18px_45px_rgba(15,23,42,0.08)] p-7 sm:p-8">
            <div className="text-center mb-7">
              <div className="flex items-center justify-center mb-4">
                <div className="w-16 h-16 rounded-full border border-[#1d4d5b]/15 bg-[#1d4d5b]/5 flex items-center justify-center text-[#1d4d5b] text-2xl font-black shadow-[0_10px_20px_rgba(29,77,91,0.08)]">
                  M
                </div>
              </div>

              <h1 className="text-3xl font-bold text-[#1d4d5b] tracking-tight">Welcome Back Admin !</h1>
              <p className="mt-2 text-sm text-slate-600 font-medium">Mukil Santhana Hallow Bricks</p>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1d4d5b]">
                  Username
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#1d4d5b]">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="Username"
                    value={loginUser}
                    onChange={(e) => setLoginUser(e.target.value)}
                    className="w-full bg-white/80 border border-[#1d4d5b]/15 rounded-xl py-3 pl-10 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1d4d5b]/10 focus:border-[#1d4d5b]/40 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1d4d5b]">
                  Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#1d4d5b]">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Password"
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                    className="w-full bg-white/80 border border-[#1d4d5b]/15 rounded-xl py-3 pl-10 pr-10 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1d4d5b]/10 focus:border-[#1d4d5b]/40 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#1d4d5b] hover:text-[#143b48] transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm text-slate-600">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 accent-[#1d4d5b] rounded border-[#1d4d5b]/30"
                  />
                  <span>Remember me</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3.5 bg-[#1d4d5b] hover:bg-[#163d49] disabled:bg-slate-400 disabled:cursor-wait text-white font-semibold text-sm rounded-xl border border-[#1d4d5b] transition-colors"
              >
                {isLoggingIn ? 'Checking credentials...' : 'Login'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // MAIN LAYOUT
  return (
    <div className="app-shell min-h-screen bg-brand-bg flex text-slate-800 transition-all duration-300">

      {/* Toast notifications portal */}
      <div className="fixed top-4 right-4 z-50 space-y-2.5 max-w-sm w-full no-print">
        {toasts.map(toast => <Toast key={toast.id} toast={toast} onRemove={removeToast} />)}
      </div>

      {/* Sidebar Navigation */}
      {/* Collapsible Mobile Drawer Background overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-2xs z-30 lg:hidden no-print"
        />
      )}

      <aside className={`fixed top-0 bottom-0 left-0 w-64 bg-brand-sidebar text-slate-300 z-40 flex flex-col justify-between transform transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } no-print shadow-xl`}>

        <div>
          {/* User Profile avatar box matching the Nirmal style */}
          <div className="p-6 border-b border-white/10 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-slate-650/40 border border-white/20 flex items-center justify-center text-white font-black text-lg mb-3 shadow-md">
              M
            </div>
            <h3 className="text-xs font-bold text-white tracking-wide">Muthumari</h3>
            <span className="text-5xs text-slate-400 mt-1 select-none font-medium">ilamukilan29@gmail.com</span>
          </div>

          {/* Nav links */}
          <nav className="p-4 space-y-1.5 overflow-y-auto max-h-[72vh]">
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isAct = activeTab === item.name;
              return (
                <button
                  key={item.name}
                  onClick={() => {
                    setActiveTab(item.name);
                    setSidebarOpen(false);
                    if (item.name === 'Sales') {
                      setInvoiceToView(null);
                    }
                  }}
                  className={`w-[92%] mx-auto p-3 rounded-full text-2xs font-bold flex items-center gap-3 transition-all ${isAct
                    ? 'bg-brand-active-bg text-brand-active-text shadow-md font-black'
                    : 'text-slate-300/80 hover:bg-white/5 hover:text-white'
                    }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-white/10" />
      </aside>

      {/* Main Panel */}
      <div className="flex-grow lg:pl-64 flex flex-col min-w-0">

        {/* Header toolbar */}
        <header className="bg-brand-main/70 border-b border-white/20 h-16 px-6 flex items-center justify-between sticky top-0 z-20 no-print shadow-2xs backdrop-blur-md">

          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-1 rounded-lg text-brand-primary hover:bg-brand-bg/50 lg:hidden"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Header welcome or title */}
            <div className="hidden sm:block text-left">
              <h2 className="text-2xs font-black text-brand-primary uppercase tracking-wider">
                {activeTab === 'Raw Materials' ? 'Raw Materials Inventory' : activeTab}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Search Pill */}
            <div className="relative hidden md:block">
              <input
                type="text"
                placeholder="Search..."
                className="bg-white/60 border border-slate-200 rounded-full py-1.5 pl-4 pr-10 text-4xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand-primary focus:border-brand-primary w-48"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2" />
            </div>

            {/* Live Notifications Indicator dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className={`p-2 rounded-full transition-all shadow-sm relative ${notifications.length > 0
                  ? 'bg-red-100 text-red-600 hover:bg-red-200'
                  : 'text-brand-primary hover:bg-white/60'
                  }`}
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" />
                )}
              </button>

              {/* Notification drop-down panel */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-100 rounded-2xl shadow-lg overflow-hidden z-30">
                  <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 uppercase">Stock Alerts</span>
                    {notifications.length > 0 && (
                      <span className="px-2 py-0.5 text-3xs font-bold bg-slate-200 text-slate-700 rounded-md">
                        {notifications.length}
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-slate-50 max-h-64 overflow-y-auto text-2xs">
                    {notifications.length > 0 ? (
                      notifications.map(notice => (
                        <div key={notice.id} className="p-3 hover:bg-slate-50 flex gap-2.5 transition-colors">
                          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-slate-700 text-xs leading-tight">{notice.title}</h4>
                            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{notice.desc}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-8 px-4 text-center text-slate-400 text-xs italic">
                        All clear. No stock alerts.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile badge and logout */}
            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
              <div className="w-8 h-8 rounded-full bg-brand-primary text-white flex items-center justify-center font-bold text-xs select-none">
                M
              </div>
              <span className="hidden sm:inline text-2xs font-extrabold text-brand-primary">
                Muthumari
              </span>
              <button
                onClick={handleLogout}
                className="ml-2 p-2 rounded-full text-brand-primary hover:bg-red-50 transition-all hover:text-red-600 shadow-sm hover:shadow-md"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content scrollable page pane */}
        <main className="p-6 flex-grow overflow-y-auto bg-brand-main">
          {activeTab === 'Dashboard' && (
            <Dashboard
              state={dbState}
              onNavigate={(tab) => {
                setActiveTab(tab);
                setInvoiceToView(null);
              }}
              onViewInvoice={triggerViewInvoice}
            />
          )}
          {activeTab === 'Raw Materials' && (
            <RawMaterials
              state={dbState}
              updateState={updateDbState}
              addToast={addToast}
              clearPurchaseLogs={clearPurchaseLogs}
            />
          )}
          {activeTab === 'Products' && (
            <Products
              state={dbState}
              updateState={updateDbState}
              addToast={addToast}
            />
          )}
          {activeTab === 'Production' && (
            <Production
              state={dbState}
              updateState={updateDbState}
              addToast={addToast}
            />
          )}
          {activeTab === 'Recipes' && (
            <RecipeManagement products={dbState.products} addToast={addToast} />
          )}
          {activeTab === 'Billing' && (
            <Billing
              state={dbState}
              updateState={updateDbState}
              addToast={addToast}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'Sales' && (
            <Sales
              state={dbState}
              updateState={updateDbState}
              addToast={addToast}
              // Custom router pass-through in case details are requested directly
              initialInvoiceId={invoiceToView?.id}
            />
          )}
          {activeTab === 'Expenses' && (
            <Expenses
              state={dbState}
              updateState={updateDbState}
              addToast={addToast}
            />
          )}
          {activeTab === 'Customers' && (
            <Customers
              state={dbState}
              updateState={updateDbState}
              addToast={addToast}
            />
          )}
          {activeTab === 'Reports' && (
            <Reports
              state={dbState}
              addToast={addToast}
            />
          )}
          {activeTab === 'Settings' && (
            <Settings
              state={dbState}
              updateState={updateDbState}
              addToast={addToast}
            />
          )}
        </main>
      </div>

      {/* Custom Logout Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white/90 rounded-2xl border border-[#1d4d5b]/10 shadow-[0_18px_45px_rgba(15,23,42,0.12)] p-6 sm:p-7 max-w-sm w-full space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#1d4d5b]/10 flex items-center justify-center">
                <LogOut className="w-5 h-5 text-[#1d4d5b]" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">Confirm Logout</h3>
                <p className="text-sm text-slate-500">Please confirm to continue</p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              Are you sure you want to logout? Your current session will end and you will need to log in again to continue.
            </p>

            <div className="flex gap-3 pt-3 border-t border-slate-200">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-[#1d4d5b]/20 text-[#1d4d5b] bg-white hover:bg-[#1d4d5b]/5 font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmLogout}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#1d4d5b] text-white font-semibold hover:bg-[#163d49] transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
