import React, { useEffect, useState } from 'react';
import { BookOpen, Edit3, Power, Plus, Save, X } from 'lucide-react';
import { recipesAPI } from '../services/api';

const emptyForm = {
    productCode: '',
    blocksPerCementPack: '',
    cementQuantityPerPack: '1',
    cementUnit: 'Packages',
    stoneChipsPerPack: '',
    stoneChipsUnit: 'Units',
    stoneDustPerPack: '',
    stoneDustUnit: 'Units',
    active: true
};

export default function RecipeManagement({ products, addToast }) {
    const [recipes, setRecipes] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);

    const loadRecipes = async () => {
        try {
            setRecipes(await recipesAPI.getAll(false));
        } catch (error) {
            addToast(error.response?.data?.message || 'Unable to fetch recipes.', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadRecipes(); }, []);

    const updateField = (field, value) => setForm(current => ({ ...current, [field]: value }));

    const editRecipe = recipe => {
        setEditingId(recipe.id);
        setShowForm(true);
        setForm({ ...recipe });
    };

    const resetForm = () => {
        setEditingId(null);
        setShowForm(false);
        setForm(emptyForm);
    };

    const saveRecipe = async event => {
        event.preventDefault();
        try {
            const blocksPerCementPack = Number(form.blocksPerCementPack);
            const cementQuantityPerPack = Number(form.cementQuantityPerPack ?? 0);
            const stoneChipsPerPack = Number(form.stoneChipsPerPack ?? 0);
            const stoneDustPerPack = Number(form.stoneDustPerPack ?? 0);

            if (!form.productCode) {
                addToast('Please select a product for the recipe.', 'error');
                return;
            }
            if (!Number.isFinite(blocksPerCementPack) || blocksPerCementPack <= 0) {
                addToast('Blocks per pack must be greater than zero.', 'error');
                return;
            }
            if (!Number.isFinite(cementQuantityPerPack) || cementQuantityPerPack < 0) {
                addToast('Cement quantity must be zero or greater.', 'error');
                return;
            }
            if (!Number.isFinite(stoneChipsPerPack) || stoneChipsPerPack < 0) {
                addToast('Stone chips must be zero or greater.', 'error');
                return;
            }
            if (!Number.isFinite(stoneDustPerPack) || stoneDustPerPack < 0) {
                addToast('Stone dust must be zero or greater.', 'error');
                return;
            }

            const payload = {
                ...form,
                blocksPerCementPack,
                cementQuantityPerPack,
                stoneChipsPerPack,
                stoneDustPerPack
            };
            if (editingId) await recipesAPI.update(editingId, payload);
            else await recipesAPI.create(payload);
            addToast('Recipe saved successfully.', 'success');
            resetForm();
            await loadRecipes();
        } catch (error) {
            addToast(error.response?.data?.message || 'Unable to save recipe. Admin access is required.', 'error');
        }
    };

    const toggleRecipe = async recipe => {
        try {
            await recipesAPI.setActive(recipe.id, !recipe.active);
            await loadRecipes();
            addToast(`Recipe ${recipe.active ? 'deactivated' : 'activated'}.`, 'success');
        } catch (error) {
            addToast(error.response?.data?.message || 'Unable to update recipe status.', 'error');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Recipe Management</h1>
                    <p className="text-sm text-slate-500 mt-1">Configure block yield and raw-material consumption per cement pack.</p>
                </div>
                <button onClick={() => { resetForm(); setShowForm(true); }} className="px-3 py-2 bg-brand-primary hover:bg-brand-secondary text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors">
                    <Plus className="w-3.5 h-3.5" /> Add Recipe
                </button>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs min-w-[760px]">
                    <thead><tr className="bg-brand-main text-slate-500 font-extrabold uppercase border-b border-slate-100">
                        <th className="p-3">Block Type</th><th className="p-3 text-right">Blocks / Pack</th><th className="p-3 text-right">Cement / Pack</th><th className="p-3 text-right">Chips / Pack</th><th className="p-3 text-right">Dust / Pack</th><th className="p-3">Status</th><th className="p-3">Actions</th>
                    </tr></thead>
                    <tbody className="divide-y divide-slate-50">
                        {recipes.map(recipe => <tr key={recipe.id}>
                            <td className="p-3"><b className="text-slate-800">{recipe.productName}</b><span className="block text-slate-400">{recipe.productCode}</span></td>
                            <td className="p-3 text-right font-bold">{recipe.blocksPerCementPack}</td>
                            <td className="p-3 text-right">{recipe.cementQuantityPerPack} {recipe.cementUnit}</td>
                            <td className="p-3 text-right">{recipe.stoneChipsPerPack} {recipe.stoneChipsUnit}</td>
                            <td className="p-3 text-right">{recipe.stoneDustPerPack} {recipe.stoneDustUnit}</td>
                            <td className="p-3"><span className="px-2 py-1 rounded-full bg-brand-main text-brand-primary font-bold">{recipe.active ? 'Active' : 'Inactive'}</span></td>
                            <td className="p-3"><div className="flex gap-2"><button title="Edit recipe" onClick={() => editRecipe(recipe)} className="p-2 rounded-lg text-brand-primary hover:bg-brand-main"><Edit3 className="w-3.5 h-3.5" /></button><button title="Activate or deactivate" onClick={() => toggleRecipe(recipe)} className="p-2 rounded-lg text-brand-primary hover:bg-brand-main"><Power className="w-3.5 h-3.5" /></button></div></td>
                        </tr>)}
                        {!loading && recipes.length === 0 && <tr><td colSpan="7" className="p-8 text-center text-slate-400">No recipes configured.</td></tr>}
                    </tbody>
                </table>
            </div>

            {showForm && <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <div className="flex items-center justify-between mb-4"><h2 className="font-bold text-slate-800 flex items-center gap-2"><BookOpen className="w-5 h-5 text-brand-primary" />{editingId ? 'Edit Recipe' : 'Add Recipe'}</h2><button onClick={resetForm} className="p-2 text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button></div>
                <form onSubmit={saveRecipe} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <label className="text-xs font-bold text-slate-500">Block Type<select required disabled={Boolean(editingId)} value={form.productCode} onChange={e => updateField('productCode', e.target.value)} className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-700"><option value="">Select product</option>{products.map(product => <option key={product.code} value={product.code}>{product.name} ({product.code})</option>)}</select></label>
                    <label className="text-xs font-bold text-slate-500">Blocks / Cement Pack<input required min="0.0001" step="0.0001" type="number" value={form.blocksPerCementPack} onChange={e => updateField('blocksPerCementPack', e.target.value)} className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-700" /></label>
                    <label className="text-xs font-bold text-slate-500">Cement / Pack<input min="0" step="0.000001" type="number" value={form.cementQuantityPerPack} onChange={e => updateField('cementQuantityPerPack', e.target.value)} className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-700" /></label>
                    <label className="text-xs font-bold text-slate-500">Chips / Pack<input min="0" step="0.000001" type="number" value={form.stoneChipsPerPack} onChange={e => updateField('stoneChipsPerPack', e.target.value)} className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-700" /></label>
                    <label className="text-xs font-bold text-slate-500">Dust / Pack<input min="0" step="0.000001" type="number" value={form.stoneDustPerPack} onChange={e => updateField('stoneDustPerPack', e.target.value)} className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-700" /></label>
                    <div className="sm:col-span-2 lg:col-span-4 flex justify-end"><button type="submit" className="px-4 py-3 bg-brand-primary hover:bg-brand-secondary text-white rounded-xl text-xs font-bold flex items-center gap-2"><Save className="w-4 h-4" /> Save Recipe</button></div>
                </form>
            </div>}
        </div>
    );
}
