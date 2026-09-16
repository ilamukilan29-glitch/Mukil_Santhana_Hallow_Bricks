import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every request
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Handle API responses and errors
API.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', {
      message: error.message,
      status: error.response?.status,
      url: error.config?.url,
      data: error.response?.data,
    });

    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('username');
      window.location.reload();
    }

    return Promise.reject(error);
  }
);

// =====================================================
// AUTH
// =====================================================

export const authAPI = {
  login: async (username, password, rememberMe = true) => {
    const response = await API.post('/auth/login', {
      username,
      password,
    });

    const data = response.data;

    if (data?.token) {
      const storage = rememberMe ? localStorage : sessionStorage;
      const otherStorage = rememberMe ? sessionStorage : localStorage;
      otherStorage.removeItem('token');
      otherStorage.removeItem('username');
      storage.setItem('token', data.token);
      storage.setItem(
        'username',
        data.username || username
      );
    }

    return data;
  },

  logout: async () => {
    try {
      await API.post('/auth/logout');
    } catch (error) {
      console.warn('Logout request failed:', error);
    }

    localStorage.removeItem('token');
    localStorage.removeItem('username');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('username');
  },

  changePassword: async (currentPassword, newPassword) => {
    const response = await API.put('/auth/password', { currentPassword, newPassword });
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    return response.data;
  },
};

// =====================================================
// DASHBOARD
// =====================================================

export const dashboardAPI = {
  getSummary: async () => {
    const response = await API.get('/dashboard/summary');
    return response.data;
  },
};

// =====================================================
// PRODUCTS
// =====================================================

export const productsAPI = {
  getAll: async () => {
    const response = await API.get('/products');
    return response.data;
  },

  getById: async (id) => {
    const response = await API.get(`/products/${id}`);
    return response.data;
  },

  create: async (product) => {
    const response = await API.post('/products', product);
    return response.data;
  },

  update: async (id, product) => {
    const response = await API.put(`/products/${id}`, product);
    return response.data;
  },
};

// =====================================================
// RAW MATERIALS
// =====================================================

export const rawMaterialsAPI = {
  getAll: async () => {
    const response = await API.get('/raw-materials');
    return response.data;
  },

  create: async (material) => {
    const response = await API.post('/raw-materials', material);
    return response.data;
  },

  update: async (id, material) => {
    const response = await API.put(
      `/raw-materials/${id}`,
      material
    );
    return response.data;
  },
};

// =====================================================
// PURCHASES
// =====================================================

export const purchasesAPI = {
  getAll: async () => {
    const response = await API.get('/purchases');
    return response.data;
  },

  create: async (purchase) => {
    const response = await API.post('/purchases', purchase);
    return response.data;
  },

  clearAll: async () => {
    await API.delete('/purchases');
  },
};

// =====================================================
// PRODUCTION
// =====================================================

export const productionAPI = {
  getAll: async () => {
    const response = await API.get('/production');
    return response.data;
  },

  create: async (production) => {
    const response = await API.post(
      '/production',
      production
    );
    return response.data;
  },

  getRecipeEstimate: async (productCode, mode, value) => {
    const response = await API.get(
      '/production/recipe-estimate',
      {
        params: {
          productCode,
          mode,
          value,
        },
      }
    );

    return response.data;
  },

  getRecipes: async () => {
    const response = await API.get('/production/recipes');
    return response.data;
  },
};

export const recipesAPI = {
  getAll: async (activeOnly = false) => {
    const response = await API.get('/recipes', { params: { activeOnly } });
    return response.data;
  },
  calculate: async (productCode, mode, value) => {
    const response = await API.get(`/recipes/${productCode}/calculate`, { params: { mode, value } });
    return response.data;
  },
  create: async (recipe) => {
    const response = await API.post('/recipes', recipe);
    return response.data;
  },
  update: async (id, recipe) => {
    const response = await API.put(`/recipes/${id}`, recipe);
    return response.data;
  },
  setActive: async (id, active) => {
    const response = await API.patch(`/recipes/${id}/active`, null, { params: { active } });
    return response.data;
  }
};

// =====================================================
// CUSTOMERS
// =====================================================

export const customersAPI = {
  getAll: async () => {
    const response = await API.get('/customers');
    return response.data;
  },

  getById: async (id) => {
    const response = await API.get(`/customers/${id}`);
    return response.data;
  },

  create: async (customer) => {
    const response = await API.post('/customers', customer);
    return response.data;
  },

  update: async (id, customer) => {
    const response = await API.put(
      `/customers/${id}`,
      customer
    );
    return response.data;
  },

  search: async (query) => {
    const response = await API.get('/customers/search', {
      params: {
        query,
      },
    });

    return response.data;
  },
};

// =====================================================
// SALES
// =====================================================

export const salesAPI = {
  getAll: async () => {
    const response = await API.get('/sales');
    return response.data;
  },

  getById: async (id) => {
    const response = await API.get(`/sales/${id}`);
    return response.data;
  },

  create: async (sale) => {
    const response = await API.post('/sales', sale);
    return response.data;
  },

  cancel: async (id) => {
    const response = await API.post(
      `/sales/${id}/cancel`
    );
    return response.data;
  },

  updatePaymentStatus: async (id, status) => {
    const response = await API.patch(`/sales/${id}/payment-status`, { status });
    return response.data;
  },

  getPdfUrl: (id) => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');

    const apiBaseUrl = import.meta.env.VITE_API_URL || '/api';

    return `${apiBaseUrl}/sales/${id}/pdf?access_token=${encodeURIComponent(
      token || ''
    )}`;
  },

  downloadPdf: async (id) => {
    const response = await API.get(`/sales/${id}/pdf`, {
      responseType: 'blob',
    });

    const blob = new Blob([response.data], {
      type: 'application/pdf',
    });

    const url = window.URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `Invoice-${id}.pdf`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(url);
  },
};

// =====================================================
// EXPENSES
// =====================================================

export const expensesAPI = {
  getAll: async () => {
    const response = await API.get('/expenses');
    return response.data;
  },

  create: async (expense) => {
    const response = await API.post('/expenses', expense);
    return response.data;
  },
};

export const expenseCategoriesAPI = {
  getAll: async () => {
    const response = await API.get('/expense-categories');
    return response.data;
  },
};

// =====================================================
// SETTINGS
// =====================================================

export const settingsAPI = {
  get: async () => {
    const response = await API.get('/settings');
    return response.data;
  },

  update: async (settings) => {
    const response = await API.put('/settings', {
      companyName: settings.companyName,
      companyAddress: settings.companyAddress,
      companyPhone: settings.companyPhone,
      companyEmail: settings.companyEmail,
      invoicePrefix: settings.invoicePrefix,
      defaultTransportCharge: Number(settings.defaultTransportCharge || 0),
      footerMessage: settings.footerMessage
    });
    return response.data;
  },
};

// =====================================================
// REPORTS
// =====================================================

export const reportsAPI = {
  getSales: async (start, end) => {
    const response = await API.get('/reports/sales', {
      params: {
        start,
        end,
      },
    });

    return response.data;
  },

  getProduction: async (start, end) => {
    const response = await API.get('/reports/production', {
      params: {
        start,
        end,
      },
    });

    return response.data;
  },

  getExpenses: async (start, end) => {
    const response = await API.get('/reports/expenses', {
      params: {
        start,
        end,
      },
    });

    return response.data;
  },

  getRawMaterialUsage: async (start, end) => {
    const response = await API.get(
      '/reports/raw-material-usage',
      {
        params: {
          start,
          end,
        },
      }
    );

    return response.data;
  },

  getStock: async () => {
    const response = await API.get('/reports/stock');
    return response.data;
  },
};

// =====================================================
// DEFAULT EXPORT
// =====================================================

export default API;