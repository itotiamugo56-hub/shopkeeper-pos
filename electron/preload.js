const { contextBridge, ipcRenderer } = require('electron');

const electronAPI = {
  // System
  health: () => ipcRenderer.invoke('system:health'),
  
  // Database
  query: (sql, params) => ipcRenderer.invoke('db:query', { sql, params }),
  transaction: (operations) => ipcRenderer.invoke('db:transaction', { operations }),
  
  // Authentication
  login: (username, password) => ipcRenderer.invoke('auth:login', { username, password }),
  
  // Products
  getAllProducts: () => ipcRenderer.invoke('products:getAll'),
  getLowStockProducts: () => ipcRenderer.invoke('products:getLowStock'),
  createProduct: (product) => ipcRenderer.invoke('products:create', product),
  updateProduct: (id, updates) => ipcRenderer.invoke('products:update', { id, ...updates }),
  adjustStock: (productId, quantity, reason, userId) => 
    ipcRenderer.invoke('products:adjustStock', { productId, quantity, reason, userId }),
  deleteProduct: (id, hardDelete = false) => 
    ipcRenderer.invoke('products:delete', { id, hardDelete }),
  
  // Sales & POS Operations
  completeSale: (saleData) => ipcRenderer.invoke('sale:complete', saleData),
  getReceipt: (saleId) => ipcRenderer.invoke('sale:getReceipt', saleId),
  printReceipt: (saleId) => ipcRenderer.invoke('printer:print', saleId),
  
  // Search
  searchProducts: (query, limit = 20) => ipcRenderer.invoke('products:search', { query, limit }),
  
  // Sales History (Step 3)
  getSalesHistory: (filters) => ipcRenderer.invoke('sales:getHistory', filters),
  getSaleDetails: (saleId) => ipcRenderer.invoke('sales:getDetails', saleId),
  getSalesStats: (filters) => ipcRenderer.invoke('sales:getStats', filters),
  voidSale: (saleId, reason, userId) => ipcRenderer.invoke('sales:void', { saleId, reason, userId }),
  
  // Daily Closing (Step 4)
  closingCheck: (date) => ipcRenderer.invoke('closing:check', date),
  getOpeningCash: () => ipcRenderer.invoke('closing:getOpeningCash'),
  getShiftData: (date) => ipcRenderer.invoke('closing:getShift', date),
  getCashierSales: (date) => ipcRenderer.invoke('closing:getCashierSales', date),
  getTopProducts: (date) => ipcRenderer.invoke('closing:getTopProducts', date),
  getHourlyBreakdown: (date) => ipcRenderer.invoke('closing:getHourlyBreakdown', date),
  saveClosing: (data) => ipcRenderer.invoke('closing:save', data),
  printClosingReport: (date) => ipcRenderer.invoke('closing:print', date),
  
  // Profit Analytics (Stripe Grade 2026)
  getProfitData: (date) => ipcRenderer.invoke('getProfitData', date),
  
  // Staff Management (Step 5)
  users: {
    getAll: () => ipcRenderer.invoke('users:getAll'),
    create: (data) => ipcRenderer.invoke('users:create', data),
    update: (id, data) => ipcRenderer.invoke('users:update', id, data),
    resetPassword: (id, newPassword) => ipcRenderer.invoke('users:resetPassword', id, newPassword),
    toggleActive: (id, isActive) => ipcRenderer.invoke('users:toggleActive', id, isActive),
    delete: (id) => ipcRenderer.invoke('users:delete', id),
    getSessions: (userId) => ipcRenderer.invoke('users:getSessions', userId),
    recordLogout: (userId) => ipcRenderer.invoke('users:recordLogout', userId)
  },
  
  // Settings (Step 6)
  settings: {
    getAll: () => ipcRenderer.invoke('settings:getAll'),
    set: (key, value) => ipcRenderer.invoke('settings:set', key, value)
  },
  
  // Tax Rates (Step 6)
  tax: {
    getAll: () => ipcRenderer.invoke('tax:getAll'),
    create: (data) => ipcRenderer.invoke('tax:create', data),
    update: (id, data) => ipcRenderer.invoke('tax:update', id, data),
    setDefault: (id) => ipcRenderer.invoke('tax:setDefault', id),
    delete: (id) => ipcRenderer.invoke('tax:delete', id)
  },
  
  // Customers (Step 6)
  customers: {
    getAll: () => ipcRenderer.invoke('customers:getAll'),
    create: (data) => ipcRenderer.invoke('customers:create', data),
    update: (id, data) => ipcRenderer.invoke('customers:update', id, data),
    delete: (id) => ipcRenderer.invoke('customers:delete', id),
    getHistory: (customerId) => ipcRenderer.invoke('customers:getHistory', customerId)
  },
  
  // Backup & Restore (Step 6)
  backup: {
    create: () => ipcRenderer.invoke('backup:create'),
    restore: (buffer) => ipcRenderer.invoke('backup:restore', buffer)
  }
};

// Expose to renderer
contextBridge.exposeInMainWorld('electronAPI', electronAPI);

console.log('[Preload] electronAPI exposed with all operations including Settings, Tax Rates, Customers, Backup/Restore, and Profit Analytics');