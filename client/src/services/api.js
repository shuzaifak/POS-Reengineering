import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Add token to requests
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle auth errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Auth API
export const authAPI = {
    login: (username, password) => api.post('/auth/login', { username, password }),
    logout: () => api.post('/auth/logout'),
    getCurrentUser: () => api.get('/auth/me')
};

// Employees API
export const employeesAPI = {
    getAll: () => api.get('/employees'),
    getByUsername: (username) => api.get(`/employees/${username}`),
    create: (data) => api.post('/employees', data),
    update: (username, data) => api.put(`/employees/${username}`, data),
    delete: (username) => api.delete(`/employees/${username}`)
};

// Inventory API
export const inventoryAPI = {
    getAll: (type) => api.get('/inventory', { params: { type } }),
    getSaleItems: () => api.get('/inventory/sale'),
    getRentalItems: () => api.get('/inventory/rental'),
    getByItemId: (itemId) => api.get(`/inventory/${itemId}`),
    create: (data) => api.post('/inventory', data),
    update: (itemId, data) => api.put(`/inventory/${itemId}`, data),
    delete: (itemId) => api.delete(`/inventory/${itemId}`)
};

// Transactions API
export const transactionsAPI = {
    create: (data) => api.post('/transactions', data),
    getById: (id) => api.get(`/transactions/${id}`),
    addItem: (id, itemId, quantity) => api.post(`/transactions/${id}/items`, { itemId, quantity }),
    removeItem: (id, itemId) => api.delete(`/transactions/${id}/items/${itemId}`),
    applyCoupon: (id, code) => api.post(`/transactions/${id}/coupon`, { code }),
    getCart: (id) => api.get(`/transactions/${id}/cart`),
    complete: (id, paymentData) => api.post(`/transactions/${id}/complete`, paymentData),
    cancel: (id) => api.post(`/transactions/${id}/cancel`)
};

// Customers API
export const customersAPI = {
    check: (phoneNumber) => api.post('/customers/check', { phoneNumber }),
    getOrCreate: (phoneNumber) => api.post('/customers', { phoneNumber }),
    getByPhone: (phoneNumber) => api.get(`/customers/${phoneNumber}`),
    getRentals: (phoneNumber) => api.get(`/customers/${phoneNumber}/rentals`),
    processReturn: (rentalIds) => api.post('/customers/return', { rentalIds })
};

export default api;
