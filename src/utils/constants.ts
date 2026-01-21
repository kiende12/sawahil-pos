export const APP_CONFIG = {
  name: 'Sawahil POS',
  version: '1.0.0-production',
  description: 'Professional Point of Sale System',
  author: 'Sawahil POS',
  
  // Business settings
  currency: 'KSh',
  taxRate: 0.16, // 16% VAT
  minAge: 18,
  
  // Technical settings
  maxBackups: 10,
  autoBackupInterval: 24 * 60 * 60 * 1000, // 24 hours
  sessionTimeout: 8 * 60 * 60 * 1000, // 8 hours
  
  // UI settings
  itemsPerPage: 20,
  searchDebounceMs: 300,
  toastDuration: 4000,
  
  // Validation limits
  maxProductNameLength: 100,
  maxDescriptionLength: 500,
  maxPriceValue: 1000000,
  maxStockValue: 10000,
  
  // File upload limits
  maxImageSize: 5 * 1024 * 1024, // 5MB
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp'],
  
  // Export settings
  maxExportRecords: 10000,
  exportFormats: ['csv', 'xlsx', 'pdf'],
  
  // Performance settings
  syncInterval: 10000, // 10 seconds
  maxCacheSize: 1000,
  enableRealTimeSync: true
} as const;

export const PAYMENT_METHODS = {
  CASH: 'cash',
  CARD: 'card',
  MPESA: 'mpesa'
} as const;

export const USER_ROLES = {
  CASHIER: 'cashier',
  MANAGER: 'manager',
  ADMIN: 'admin'
} as const;

export const TRANSACTION_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  REFUNDED: 'refunded'
} as const;

export const STOCK_MOVEMENT_TYPES = {
  SALE: 'sale',
  RESTOCK: 'restock',
  ADJUSTMENT: 'adjustment',
  RETURN: 'return',
  DAMAGE: 'damage'
} as const;