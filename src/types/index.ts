export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  size: string;
  sku: string;
  barcode: string;
  price: number;
  costPrice: number;
  stock: number;
  minStock: number;
  alcoholContent?: number;
  isRestricted: boolean;
  vatPercentage: number; // VAT percentage (0-100)
  image?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  discount?: {
    type: 'percentage' | 'fixed';
    value: number;
    reason: string;
  };
}

export interface Transaction {
  id: string;
  timestamp: Date;
  items: CartItem[];
  subtotal: number;
  tax: number;
  total: number;
  totalCost: number;
  grossProfit: number;
  paymentMethod: PaymentMethod;
  paymentDetails?: PaymentDetails;
  customerAge?: number;
  totalDiscount?: number;
  discountedItems?: number;
}

export type PaymentMethod = 'cash' | 'card' | 'mpesa';

export type UserRole = 'cashier' | 'manager' | 'admin';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  isActive: boolean;
  createdAt: Date;
  lastLogin?: Date;
  authMethod?: 'role_selection' | 'pin_code';
  pinCode?: string;
  pinAttempts?: number;
  pinLockedUntil?: Date;
  pinCreatedAt?: Date;
  pinExpiresAt?: Date;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  products: string[]; // Product IDs
  isActive: boolean;
  createdAt: Date;
  notes?: string;
}

export interface RestockOrder {
  id: string;
  supplierId: string;
  items: RestockItem[];
  status: 'pending' | 'ordered' | 'received' | 'cancelled';
  orderDate: Date;
  expectedDate?: Date;
  receivedDate?: Date;
  totalCost: number;
  notes?: string;
}

export interface RestockItem {
  productId: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export interface PaymentDetails {
  method: PaymentMethod;
  splitPayments?: SplitPayment[];
  amountReceived?: number;
  change?: number;
  cardDetails?: {
    lastFour: string;
    type: string;
  };
  mpesaDetails?: {
    phoneNumber: string;
    transactionId: string;
    checkoutRequestID?: string;
    merchantRequestID?: string;
  };
}

export interface SplitPayment {
  method: PaymentMethod;
  amount: number;
  cardDetails?: {
    lastFour: string;
    type: string;
  };
  mpesaDetails?: {
    phoneNumber: string;
    transactionId: string;
    checkoutRequestID?: string;
    merchantRequestID?: string;
  };
}

export interface DailyStockRecord {
  id: string;
  date: Date;
  productId: string;
  openingStock: number;
  closingStock: number;
  stockMovements: StockMovement[];
}

export interface StockMovement {
  id: string;
  timestamp: Date;
  type: 'sale' | 'restock' | 'adjustment';
  quantity: number;
  reason?: string;
  transactionId?: string;
}

export interface CashDrawerEntry {
  id: string;
  timestamp: Date;
  type: 'opening' | 'sale' | 'expense' | 'deposit' | 'withdrawal' | 'closing';
  amount: number;
  paymentMethod: PaymentMethod;
  description: string;
  transactionId?: string;
  userId: string;
  runningBalance: number;
}

export interface CashDrawerSession {
  id: string;
  userId: string;
  startTime: Date;
  endTime?: Date;
  openingBalance: {
    cash: number;
    mpesa: number;
    card: number;
  };
  closingBalance?: {
    cash: number;
    mpesa: number;
    card: number;
  };
  entries: CashDrawerEntry[];
  isActive: boolean;
}

export interface BusinessExpense {
  id: string;
  name: string;
  amount: number;
  frequency: 'monthly' | 'weekly' | 'daily' | 'yearly';
  category: 'rent' | 'utilities' | 'licenses' | 'salaries' | 'other';
  isActive: boolean;
  createdAt: Date;
  notes?: string;
}

export interface TaxSettings {
  turnoverTaxRate: number; // Monthly turnover tax rate (default 1.5%)
  vatRates: {
    standard: number; // 16%
    reduced: number;  // 8%
    zero: number;     // 0%
  };
  turnoverTaxThreshold: number; // Monthly threshold for turnover tax
  isVatRegistered: boolean;
}

export interface ProfitAnalysis {
  period: {
    startDate: Date;
    endDate: Date;
  };
  revenue: {
    totalSales: number;
    totalCost: number;
    grossProfit: number;
    grossProfitMargin: number;
  };
  expenses: {
    totalExpenses: number;
    breakdown: { [category: string]: number };
  };
  taxes: {
    turnoverTax: number;
    vatCollected: number;
    vatPayable: number;
    totalTaxLiability: number;
  };
  netProfit: number;
  netProfitMargin: number;
  partnerShares?: {
    totalPartnerShare: number;
    individualShares: Array<{
      partner: {
        id: string;
        name: string;
        isActive: boolean;
        createdAt: string;
        notes?: string;
      };
      amount: number;
      percentage: number;
    }>;
  };
  finalProfit: number;
  kpis: {
    averageTransactionValue: number;
    transactionCount: number;
    averageProfitPerTransaction: number;
    stockTurnoverRatio: number;
    expenseRatio: number;
    taxBurden: number;
    returnOnInvestment: number;
    breakEvenPoint: number;
    // Enhanced KPIs
    revenueGrowthRate: number; // Percentage growth vs previous period
    profitGrowthRate: number; // Profit growth vs previous period
    customerAcquisitionCost: number; // Cost to acquire new customer
    customerGrowthRate: number; // Customer base growth rate
    averageItemsPerTransaction: number; // Items per transaction
    inventoryTurnoverDays: number; // Days to turn over inventory
    cashFlowRatio: number; // Cash flow efficiency
    operatingMargin: number; // Operating profit margin
    assetTurnoverRatio: number; // Revenue per asset dollar
    debtToEquityRatio: number; // Financial leverage
    currentRatio: number; // Current assets / current liabilities
    quickRatio: number; // Quick assets / current liabilities
    grossMarginTrend: number; // Change in gross margin
    salesPerSquareFoot: number; // Revenue per square foot
    salesPerEmployee: number; // Revenue per employee
    profitPerEmployee: number; // Profit per employee
    costEfficiencyRatio: number; // Cost efficiency percentage
    productivityIndex: number; // Overall productivity score
    customerRetentionRate: number; // Customer retention percentage
    averageOrderValue: number; // Average order value
    customerLifetimeValue: number; // Estimated customer lifetime value
    conversionRate: number; // Sales conversion rate
    seasonalityIndex: number; // Seasonal performance index
    priceElasticity: number; // Price sensitivity measure
    marketShare: number; // Estimated market share percentage
    competitivePosition: number; // Competitive position score (0-100)
    brandStrength: number; // Brand strength score (0-100)
    customerSatisfactionIndex: number; // Customer satisfaction proxy (0-100)
    riskAssessmentScore: number; // Overall business risk score (0-100)
  };
}

export interface ShopSettings {
  id: string;
  shopName: string;
  shopDescription?: string;
  address?: string;
  phone?: string;
  email?: string;
  logo?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuditLogEntry {
  id: string;
  timestamp: Date;
  userId: string;
  userRole: UserRole;
  userName: string;
  action: 'create' | 'update' | 'delete';
  entityType: 'product' | 'user' | 'supplier' | 'restock_order' | 'transaction' | 'cash_drawer' | 'expense' | 'settings';
  entityId: string;
  entityName: string;
  changes: AuditChange[];
  ipAddress?: string;
  userAgent?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
}

export interface AuditChange {
  field: string;
  fieldLabel: string;
  oldValue: any;
  newValue: any;
  changeType: 'added' | 'modified' | 'removed';
}

export interface SuspiciousActivity {
  id: string;
  timestamp: Date;
  userId: string;
  userName: string;
  activityType: 'bulk_price_change' | 'stock_manipulation' | 'large_discount' | 'frequent_edits' | 'unusual_hours' | 'high_value_transaction';
  description: string;
  severity: 'medium' | 'high' | 'critical';
  relatedAuditIds: string[];
  isResolved: boolean;
  resolvedBy?: string;
  resolvedAt?: Date;
  notes?: string;
}

export interface CreditSale {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  transactionId: string;
  amount: number;
  dueDate: Date;
  status: 'pending' | 'partial' | 'paid' | 'overdue';
  createdAt: Date;
  createdBy: string;
  payments: CreditPayment[];
  notes?: string;
}

export interface CreditPayment {
  id: string;
  creditSaleId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate: Date;
  receivedBy: string;
  notes?: string;
}

export interface TrustedCustomer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  creditLimit: number;
  currentBalance: number;
  isActive: boolean;
  createdAt: Date;
  notes?: string;
}

export interface RefundTransaction {
  id: string;
  originalTransactionId: string;
  refundAmount: number;
  refundMethod: PaymentMethod;
  reason: string;
  refundedItems: RefundItem[];
  processedBy: string;
  processedAt: Date;
  status: 'pending' | 'completed' | 'cancelled';
  notes?: string;
}

export interface RefundItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalRefund: number;
  reason: string;
}

export interface Employee {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  position: string;
  department: string;
  salary: number;
  hireDate: Date;
  isActive: boolean;
  address: string;
  emergencyContact: {
    name: string;
    phone: string;
    relationship: string;
  };
  bankDetails?: {
    bankName: string;
    accountNumber: string;
    branchCode: string;
  };
  documents: EmployeeDocument[];
  performanceReviews: PerformanceReview[];
  leaveRecords: LeaveRecord[];
  createdAt: Date;
  notes?: string;
}

export interface EmployeeDocument {
  id: string;
  type: 'id_copy' | 'contract' | 'certificate' | 'photo' | 'other';
  name: string;
  url: string;
  uploadedAt: Date;
  uploadedBy: string;
}

export interface PerformanceReview {
  id: string;
  employeeId: string;
  reviewDate: Date;
  reviewPeriod: string;
  overallRating: number; // 1-5 scale
  strengths: string[];
  areasForImprovement: string[];
  goals: string[];
  reviewedBy: string;
  comments: string;
}

export interface LeaveRecord {
  id: string;
  employeeId: string;
  leaveType: 'annual' | 'sick' | 'maternity' | 'paternity' | 'emergency' | 'unpaid';
  startDate: Date;
  endDate: Date;
  days: number;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  reason: string;
  approvedBy?: string;
  approvedAt?: Date;
  notes?: string;
}

export interface HumanResourcesProps {
  currentUser: User | null;
  onNavigateBack?: () => void;
}