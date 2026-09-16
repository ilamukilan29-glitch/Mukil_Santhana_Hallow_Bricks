import React, { useState } from 'react';
import {
  DollarSign,
  Plus,
  Calendar,
  ListFilter,
  Clock,
  TrendingDown,
  Layers,
  FileText,
  Filter
} from 'lucide-react';
import { CustomChart } from './CustomChart';
import { getExpenseCategoryColor } from '../utils/expenseColors';

export default function Expenses({ state, updateState, addToast }) {
  const { expenses, expenseCategories = [] } = state;
  const [activeSubTab, setActiveSubTab] = useState('dashboard'); // 'dashboard' | 'add' | 'history'
  const [filterCategory, setFilterCategory] = useState('All');

  const defaultExpenseCategories = [
    { id: 'land-rent', name: 'Land Rent' },
    { id: 'electricity-bill', name: 'Electricity Bill' },
    { id: 'labour-salary', name: 'Labour Salary' },
    { id: 'tea-tips', name: 'Tea Tips' }
  ];
  const normalizedExpenseCategories = [...new Map(
    [...defaultExpenseCategories, ...expenseCategories, ...expenses.map(expense => ({ name: expense.category }))].map(category => {
      const name = String(category?.name || '').trim();
      if (!name) return null;
      return [name.toLowerCase(), {
        id: category?.id || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        name,
        color: category?.color
      }];
    }).filter(Boolean))
  ].map(([, value], index) => ({
    ...value,
    color: getExpenseCategoryColor(value.name)
  }));

  const allExpenseCategories = [...normalizedExpenseCategories, { id: 'custom-category', name: 'Custom' }];

  // Add Expense form states
  const [expDate, setExpDate] = useState(new Date().toISOString().split('T')[0]);
  const [expCategory, setExpCategory] = useState('');
  const [customCategoryText, setCustomCategoryText] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDesc, setExpDesc] = useState('');

  // Currency / formatting helper
  const formatRupee = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  // 1. STATS CALCULATION
  const todayStr = new Date().toLocaleDateString('en-GB').replace(/\//g, '-');

  // Today's Expense
  const todayExpensesVal = expenses
    .filter(e => e.date === todayStr)
    .reduce((sum, e) => sum + e.amount, 0);

  // This Week's Expense
  const today = new Date();
  const diff = today.getDate() - today.getDay() + (today.getDay() === 0 ? -6 : 1);
  const mon = new Date(today.setDate(diff));
  mon.setHours(0, 0, 0, 0);
  const weeklyExpensesVal = expenses
    .filter(e => {
      const parts = e.date.split('-');
      const d = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
      return d >= mon;
    })
    .reduce((sum, e) => sum + e.amount, 0);

  // This Month's Expense
  const currentMonthStr = todayStr.substring(3); // MM-YYYY
  const monthlyExpensesVal = expenses
    .filter(e => e.date.endsWith(currentMonthStr))
    .reduce((sum, e) => sum + e.amount, 0);

  // This Year's Expense
  const currentYearStr = todayStr.substring(6); // YYYY
  const yearlyExpensesVal = expenses
    .filter(e => e.date.endsWith(currentYearStr))
    .reduce((sum, e) => sum + e.amount, 0);

  // 2. CATEGORY BREAKDOWN LIST
  const getCategoryBreakdown = () => {
    return normalizedExpenseCategories.map(category => {
      const sum = expenses
        .filter(e => e.category === category.name)
        .reduce((acc, curr) => acc + curr.amount, 0);

      return {
        label: category.name,
        value: sum,
        color: category.color
      };
    });
  };

  const categoryBreakdown = getCategoryBreakdown();
  const totalCategoryExpenses = categoryBreakdown.reduce((sum, c) => sum + c.value, 0);

  // 3. FILTERED HISTORY
  const filteredExpenses = expenses.filter(exp => {
    return filterCategory === 'All' || exp.category === filterCategory;
  });

  // 4. SAVE EXPENSE ACTION
  const handleSaveExpense = async (e) => {
    e.preventDefault();

    const finalCategory = expCategory === 'custom-category' ? customCategoryText.trim() : expCategory;

    if (!finalCategory) {
      addToast('Please select or enter a category.', 'error');
      return;
    }
    if (!expAmount || isNaN(expAmount) || Number(expAmount) <= 0) {
      addToast('Please enter a valid expense amount.', 'error');
      return;
    }

    // Convert date YYYY-MM-DD -> DD-MM-YYYY
    const [y, m, d] = expDate.split('-');
    const formattedDate = `${d}-${m}-${y}`;

    const newExpense = {
      id: `EXP-${Math.floor(1000 + Math.random() * 9000)}`,
      date: formattedDate,
      category: finalCategory,
      amount: Number(expAmount),
      description: expDesc || `${finalCategory} payment`
    };

    const saved = await updateState({
      expenses: [newExpense, ...expenses]
    });

    if (!saved) return;

    // Reset Form
    setExpCategory('');
    setCustomCategoryText('');
    setExpAmount('');
    setExpDesc('');

    addToast('Expense logged successfully!', 'success');
    setActiveSubTab('dashboard');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Expense Ledger</h1>
          <p className="text-sm text-slate-500 mt-1">Log operating costs, view salary logs, and inspect category allocation charts.</p>
        </div>

        {/* Sub Navigation */}
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-center">
          <button
            onClick={() => setActiveSubTab('dashboard')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSubTab === 'dashboard'
              ? 'bg-white text-indigo-655 shadow-xs'
              : 'text-slate-505 hover:text-slate-700'
              }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveSubTab('add')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSubTab === 'add'
              ? 'bg-white text-indigo-655 shadow-xs'
              : 'text-slate-505 hover:text-slate-700'
              }`}
          >
            Add Expense
          </button>
          <button
            onClick={() => setActiveSubTab('history')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSubTab === 'history'
              ? 'bg-white text-indigo-655 shadow-xs'
              : 'text-slate-505 hover:text-slate-700'
              }`}
          >
            Expense Log
          </button>
        </div>
      </div>

      {/* 1. EXPENSE DASHBOARD VIEW */}
      {activeSubTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <span className="text-2xs font-semibold text-slate-400 uppercase tracking-wider block">Today's Expenses</span>
              <span className="text-xl font-extrabold text-slate-800 mt-2 block">
                {formatRupee(todayExpensesVal)}
              </span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <span className="text-2xs font-semibold text-slate-400 uppercase tracking-wider block">This Week's Expenses</span>
              <span className="text-xl font-extrabold text-slate-800 mt-2 block">
                {formatRupee(weeklyExpensesVal)}
              </span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <span className="text-2xs font-semibold text-slate-400 uppercase tracking-wider block">This Month's Expenses</span>
              <span className="text-xl font-extrabold text-slate-800 mt-2 block">
                {formatRupee(monthlyExpensesVal)}
              </span>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
              <span className="text-2xs font-semibold text-slate-400 uppercase tracking-wider block">This Year's Expenses</span>
              <span className="text-xl font-extrabold text-slate-800 mt-2 block">
                {formatRupee(yearlyExpensesVal)}
              </span>
            </div>
          </div>

          {/* Chart Breakout & Table splits */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Pie Chart display */}
            <div className="lg:col-span-1 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="font-bold text-slate-805 text-sm mb-4">Category Distribution</h3>
              {expenses.length > 0 ? (
                <CustomChart type="doughnut" data={categoryBreakdown.filter(c => c.value > 0)} height={200} />
              ) : (
                <div className="text-center py-12 text-slate-400 text-xs italic">
                  No logged expenses yet.
                </div>
              )}
            </div>

            {/* List breakdown of category totals */}
            <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-slate-805 text-sm mb-4">Category Totals Summary</h3>
                <div className="divide-y divide-slate-50 text-xs">
                  {categoryBreakdown.map((cat, idx) => (
                    <div key={cat.label} className="flex items-center justify-between gap-4 py-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                        <span className="text-slate-650 font-semibold truncate">{cat.label}</span>
                      </div>
                      <span className="font-extrabold text-slate-800 whitespace-nowrap">
                        {formatRupee(cat.value)}{' '}
                        <span className="text-[10px] text-slate-400 font-normal">
                          ({totalCategoryExpenses > 0 ? ((cat.value / totalCategoryExpenses) * 100).toFixed(0) : 0}%)
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 mt-4 flex items-end justify-between font-black text-slate-800 text-sm">
                <span className="uppercase text-slate-400 text-2xs">Total Operating Cost</span>
                <span className="text-base text-rose-600">{formatRupee(totalCategoryExpenses)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. ADD EXPENSE ENTRY FORM */}
      {activeSubTab === 'add' && (
        <div className="max-w-xl mx-auto bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-800 text-sm flex items-center gap-1.5 pb-2 border-b border-slate-100">
            <DollarSign className="w-5 h-5 text-rose-500" />
            <span>Record Business Expense</span>
          </h3>

          <form onSubmit={handleSaveExpense} className="space-y-4 text-xs font-semibold">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Expense Date
                </label>
                <input
                  type="date"
                  required
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Category
                </label>
                <select
                  required
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-100 focus:border-rose-300 font-bold"
                >
                  <option value="">-- Choose Category --</option>
                  {allExpenseCategories.map(category => (
                    <option key={category.id} value={category.id === 'custom-category' ? 'custom-category' : category.name}>{category.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {expCategory === 'custom-category' && (
              <div>
                <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Custom Expense Name
                </label>
                <input
                  type="text"
                  value={customCategoryText}
                  onChange={(e) => setCustomCategoryText(e.target.value)}
                  placeholder="e.g. Staff welfare, transport, machine repair"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-100 focus:border-rose-300"
                />
              </div>
            )}

            <div>
              <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Amount (₹)
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-405 text-xs font-bold select-none">
                  ₹
                </span>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="e.g. 75000"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-3 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none font-extrabold"
                />
              </div>
            </div>

            <div>
              <label className="block text-2xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Description / Payment Memo
              </label>
              <textarea
                required
                placeholder="e.g. Wage salaries paid to Shift-A workers."
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none h-24"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3.5 bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors uppercase tracking-wider"
              >
                Save Expense Record
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. EXPENSE HISTORY LEDGER TABLE */}
      {activeSubTab === 'history' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-slate-100">
            <h3 className="font-bold text-slate-805 text-sm flex items-center gap-1.5">
              <FileText className="w-5 h-5 text-indigo-600" />
              <span>Expense History logs</span>
            </h3>

            {/* Filter */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Filter category:</span>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl p-2 font-semibold text-slate-700"
              >
                <option value="All">All Categories</option>
                {normalizedExpenseCategories.map(category => (
                  <option key={category.id} value={category.name}>{category.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full min-w-[780px] table-fixed text-left border-collapse text-xs">
              <colgroup>
                <col className="w-[112px]" />
                <col className="w-[132px]" />
                <col className="w-[170px]" />
                <col className="w-[140px]" />
                <col />
              </colgroup>
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="p-3 font-semibold">Date</th>
                  <th className="p-3 font-semibold">Expense ID</th>
                  <th className="p-3 font-semibold">Category</th>
                  <th className="p-3 font-semibold text-right">Amount</th>
                  <th className="p-3 font-semibold">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredExpenses.map(exp => (
                  <tr key={exp.id} className="hover:bg-slate-50/50 transition-colors align-top">
                    <td className="p-3 text-slate-505 font-medium whitespace-nowrap">{exp.date}</td>
                    <td className="p-3 font-bold text-slate-800 font-mono whitespace-nowrap">{exp.id}</td>
                    <td className="p-3 font-semibold text-slate-700 break-words">{exp.category}</td>
                    <td className="p-3 text-right font-extrabold text-rose-600 whitespace-nowrap">{formatRupee(exp.amount)}</td>
                    <td className="p-3 text-slate-500 italic break-words">{exp.description}</td>
                  </tr>
                ))}
                {filteredExpenses.length === 0 && (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-slate-400 italic">
                      No expenses logged for this filter category.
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
