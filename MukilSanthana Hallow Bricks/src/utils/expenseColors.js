const expenseColorPalette = [
    '#0F766E',
    '#2563EB',
    '#D97706',
    '#BE123C',
    '#7C3AED',
    '#4D7C0F',
    '#C2410C',
    '#475569'
];

const namedExpenseColors = {
    'land rent': '#0F766E',
    'electricity bill': '#2563EB',
    'labour charge': '#D97706',
    'labour salary': '#D97706',
    'tea tips': '#7C3AED',
    other: '#475569'
};

export function getExpenseCategoryColor(name) {
    const normalizedName = String(name || '').trim().toLowerCase();
    if (namedExpenseColors[normalizedName]) {
        return namedExpenseColors[normalizedName];
    }

    const hash = [...normalizedName].reduce((total, character) => total + character.charCodeAt(0), 0);
    return expenseColorPalette[hash % expenseColorPalette.length];
}
