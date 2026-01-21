import { supabase } from '../lib/supabase';
import { 
  Product, 
  Transaction, 
  User, 
  Supplier, 
  RestockOrder, 
  CashDrawerSession, 
  CashDrawerEntry,
  DailyStockRecord,
  Employee,
  EmployeeDocument,
  PerformanceReview,
  LeaveRecord,
  TrustedCustomer,
  CreditSale,
  CreditPayment,
  RefundTransaction
} from '../types';

export class SupabaseService {
  // Products
  static async getProducts(): Promise<Product[]> {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('name');

    if (error) throw error;

    return data.map(product => ({
      id: product.id,
      name: product.name,
      brand: product.brand,
      category: product.category,
      size: product.size,
      sku: product.sku,
      barcode: product.barcode,
      price: parseFloat(product.price),
      costPrice: parseFloat(product.cost_price),
      stock: product.stock,
      minStock: product.min_stock,
      alcoholContent: product.alcohol_content ? parseFloat(product.alcohol_content) : undefined,
      isRestricted: product.is_restricted,
      vatPercentage: parseFloat(product.vat_percentage),
      image: product.image_url
    }));
  }

  static async createProduct(product: Omit<Product, 'id'> | Product): Promise<Product> {
    const { data, error } = await supabase
      .from('products')
      .insert({
        name: product.name,
        brand: product.brand,
        category: product.category,
        size: product.size,
        sku: product.sku,
        barcode: product.barcode,
        price: product.price,
        cost_price: product.costPrice,
        stock: product.stock,
        min_stock: product.minStock,
        alcohol_content: product.alcoholContent,
        is_restricted: product.isRestricted,
        vat_percentage: product.vatPercentage,
        image_url: product.image
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      name: data.name,
      brand: data.brand,
      category: data.category,
      size: data.size,
      sku: data.sku,
      barcode: data.barcode,
      price: parseFloat(data.price),
      costPrice: parseFloat(data.cost_price),
      stock: data.stock,
      minStock: data.min_stock,
      alcoholContent: data.alcohol_content ? parseFloat(data.alcohol_content) : undefined,
      isRestricted: data.is_restricted,
      vatPercentage: parseFloat(data.vat_percentage),
      image: data.image_url
    };
  }

  static async updateProduct(id: string, product: Partial<Product>): Promise<void> {
    const updateData: any = {};
    
    if (product.name !== undefined) updateData.name = product.name;
    if (product.brand !== undefined) updateData.brand = product.brand;
    if (product.category !== undefined) updateData.category = product.category;
    if (product.size !== undefined) updateData.size = product.size;
    if (product.sku !== undefined) updateData.sku = product.sku;
    if (product.barcode !== undefined) updateData.barcode = product.barcode;
    if (product.price !== undefined) updateData.price = product.price;
    if (product.costPrice !== undefined) updateData.cost_price = product.costPrice;
    if (product.stock !== undefined) updateData.stock = product.stock;
    if (product.minStock !== undefined) updateData.min_stock = product.minStock;
    if (product.alcoholContent !== undefined) updateData.alcohol_content = product.alcoholContent;
    if (product.isRestricted !== undefined) updateData.is_restricted = product.isRestricted;
    if (product.vatPercentage !== undefined) updateData.vat_percentage = product.vatPercentage;
    if (product.image !== undefined) updateData.image_url = product.image;

    const { error } = await supabase
      .from('products')
      .update(updateData)
      .eq('id', id);

    if (error) throw error;
  }

  static async deleteProduct(id: string): Promise<void> {
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  static async updateProductStock(
    productId: string, 
    quantityChange: number, 
    reason?: string, 
    userId?: string
  ): Promise<void> {
    const { error } = await supabase.rpc('update_product_stock', {
      movement_reason: reason || null,
      movement_user_id: userId || null,
      quantity_change: quantityChange,
      target_product_id: productId
    });

    if (error) throw error;
  }

  // Transactions
  static async getTransactions(): Promise<Transaction[]> {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('timestamp', { ascending: false });

    if (error) throw error;

    return data.map(transaction => ({
      id: transaction.id,
      timestamp: new Date(transaction.timestamp),
      items: transaction.items,
      subtotal: parseFloat(transaction.subtotal),
      tax: parseFloat(transaction.tax),
      total: parseFloat(transaction.total),
      totalCost: transaction.total_cost ? parseFloat(transaction.total_cost) : 0,
      grossProfit: transaction.gross_profit ? parseFloat(transaction.gross_profit) : 0,
      paymentMethod: transaction.payment_method,
      paymentDetails: transaction.payment_details,
      customerAge: transaction.customer_age,
      totalDiscount: transaction.total_discount ? parseFloat(transaction.total_discount) : undefined,
      discountedItems: transaction.discounted_items
    }));
  }

  static async createTransaction(transaction: Transaction, userId?: string): Promise<void> {
    const { error } = await supabase
      .from('transactions')
      .insert({
        id: transaction.id,
        user_id: userId,
        timestamp: transaction.timestamp.toISOString(),
        items: transaction.items,
        subtotal: transaction.subtotal,
        tax: transaction.tax,
        total: transaction.total,
        total_cost: transaction.totalCost,
        gross_profit: transaction.grossProfit,
        payment_method: transaction.paymentMethod,
        payment_details: transaction.paymentDetails,
        customer_age: transaction.customerAge,
        total_discount: transaction.totalDiscount,
        discounted_items: transaction.discountedItems
      });

    if (error) throw error;
  }

  static async getTransactionsByDateRange(startDate: Date, endDate: Date): Promise<Transaction[]> {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .gte('timestamp', startDate.toISOString())
      .lte('timestamp', endDate.toISOString())
      .order('timestamp', { ascending: false });

    if (error) throw error;

    return data.map(transaction => ({
      id: transaction.id,
      timestamp: new Date(transaction.timestamp),
      items: transaction.items,
      subtotal: parseFloat(transaction.subtotal),
      tax: parseFloat(transaction.tax),
      total: parseFloat(transaction.total),
      totalCost: transaction.total_cost ? parseFloat(transaction.total_cost) : 0,
      grossProfit: transaction.gross_profit ? parseFloat(transaction.gross_profit) : 0,
      paymentMethod: transaction.payment_method,
      paymentDetails: transaction.payment_details,
      customerAge: transaction.customer_age,
      totalDiscount: transaction.total_discount ? parseFloat(transaction.total_discount) : undefined,
      discountedItems: transaction.discounted_items
    }));
  }

  // Users
  static async getUsers(): Promise<User[]> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(user => ({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      firstName: user.first_name,
      lastName: user.last_name,
      isActive: user.is_active,
      createdAt: new Date(user.created_at),
      lastLogin: user.last_login ? new Date(user.last_login) : undefined,
      authMethod: user.auth_method,
      pinCode: user.pin_code,
      pinAttempts: user.pin_attempts,
      pinLockedUntil: user.pin_locked_until ? new Date(user.pin_locked_until) : undefined,
      pinCreatedAt: user.pin_created_at ? new Date(user.pin_created_at) : undefined,
      pinExpiresAt: user.pin_expires_at ? new Date(user.pin_expires_at) : undefined
    }));
  }

  static async createUser(user: Omit<User, 'id' | 'createdAt'> | User): Promise<User> {
    const { data, error } = await supabase
      .from('users')
      .insert({
        username: user.username,
        email: user.email,
        role: user.role,
        first_name: user.firstName,
        last_name: user.lastName,
        is_active: user.isActive,
        auth_method: user.authMethod || 'role_selection',
        pin_code: user.pinCode,
        pin_created_at: user.pinCreatedAt?.toISOString(),
        pin_expires_at: user.pinExpiresAt?.toISOString(),
        pin_attempts: user.pinAttempts || 0
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      username: data.username,
      email: data.email,
      role: data.role,
      firstName: data.first_name,
      lastName: data.last_name,
      isActive: data.is_active,
      createdAt: new Date(data.created_at),
      lastLogin: data.last_login ? new Date(data.last_login) : undefined,
      authMethod: data.auth_method,
      pinCode: data.pin_code,
      pinAttempts: data.pin_attempts,
      pinLockedUntil: data.pin_locked_until ? new Date(data.pin_locked_until) : undefined,
      pinCreatedAt: data.pin_created_at ? new Date(data.pin_created_at) : undefined,
      pinExpiresAt: data.pin_expires_at ? new Date(data.pin_expires_at) : undefined
    };
  }

  static async updateUser(id: string, user: Partial<User>): Promise<void> {
    const updateData: any = {};
    
    if (user.username !== undefined) updateData.username = user.username;
    if (user.email !== undefined) updateData.email = user.email;
    if (user.role !== undefined) updateData.role = user.role;
    if (user.firstName !== undefined) updateData.first_name = user.firstName;
    if (user.lastName !== undefined) updateData.last_name = user.lastName;
    if (user.isActive !== undefined) updateData.is_active = user.isActive;
    if (user.authMethod !== undefined) updateData.auth_method = user.authMethod;
    if (user.pinCode !== undefined) updateData.pin_code = user.pinCode;
    if (user.pinAttempts !== undefined) updateData.pin_attempts = user.pinAttempts;
    if (user.pinLockedUntil !== undefined) updateData.pin_locked_until = user.pinLockedUntil?.toISOString();
    if (user.pinCreatedAt !== undefined) updateData.pin_created_at = user.pinCreatedAt?.toISOString();
    if (user.pinExpiresAt !== undefined) updateData.pin_expires_at = user.pinExpiresAt?.toISOString();

    const { error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', id);

    if (error) throw error;
  }

  static async updateUserLastLogin(id: string): Promise<void> {
    const { error } = await supabase
      .from('users')
      .update({ last_login: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;
  }

  static async checkEmailExists(email: string, excludeId?: string): Promise<boolean> {
    let query = supabase
      .from('users')
      .select('id')
      .eq('email', email);

    if (excludeId) {
      query = query.neq('id', excludeId);
    }

    const { data, error } = await query;

    if (error) throw error;

    return data.length > 0;
  }

  // PIN Authentication
  static async authenticateWithPin(role: string, pinCode: string): Promise<User | null> {
    const { data, error } = await supabase.rpc('authenticate_user_pin', {
      user_role: role,
     user_pin: pinCode
    });

    if (error) {
      console.error('PIN authentication error:', error);
      return null;
    }

    if (!data || data.length === 0) {
      return null;
    }

    const userData = data[0];
    return {
      id: userData.user_id,
      username: userData.username,
      email: userData.email,
      role: userData.role,
      firstName: userData.first_name,
      lastName: userData.last_name,
      isActive: userData.is_active,
      createdAt: new Date(), // Will be populated from full user data
      authMethod: userData.auth_method,
      pinExpiresAt: userData.pin_expires_at ? new Date(userData.pin_expires_at) : undefined
    };
  }

  static async setUserPin(userId: string, pinCode: string, expiryDays: number = 90): Promise<boolean> {
    const { data, error } = await supabase.rpc('set_user_pin', {
      target_user_id: userId,
      new_pin: pinCode,
      expiry_days: expiryDays
    });

    if (error) {
      console.error('Set PIN error:', error);
      throw error;
    }

    return data;
  }

  static async resetPinAttempts(userId: string): Promise<boolean> {
    const { data, error } = await supabase.rpc('reset_pin_attempts', {
      target_user_id: userId
    });

    if (error) {
      console.error('Reset PIN attempts error:', error);
      throw error;
    }

    return data;
  }

  static async getPinStatus(userId: string): Promise<any> {
    const { data, error } = await supabase.rpc('get_pin_status', {
      target_user_id: userId
    });

    if (error) {
      console.error('Get PIN status error:', error);
      throw error;
    }

    return data[0] || null;
  }

  static async getUsersByRole(role: string): Promise<User[]> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('role', role)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(user => ({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      firstName: user.first_name,
      lastName: user.last_name,
      isActive: user.is_active,
      createdAt: new Date(user.created_at),
      lastLogin: user.last_login ? new Date(user.last_login) : undefined,
      authMethod: user.auth_method,
      pinCode: user.pin_code,
      pinAttempts: user.pin_attempts,
      pinLockedUntil: user.pin_locked_until ? new Date(user.pin_locked_until) : undefined,
      pinCreatedAt: user.pin_created_at ? new Date(user.pin_created_at) : undefined,
      pinExpiresAt: user.pin_expires_at ? new Date(user.pin_expires_at) : undefined
    }));
  }

  // Get all users with PIN authentication enabled
  static async getUsersWithPinAuth(): Promise<User[]> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('auth_method', 'pin_code')
      .eq('is_active', true)
      .not('pin_code', 'is', null)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(user => ({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      firstName: user.first_name,
      lastName: user.last_name,
      isActive: user.is_active,
      createdAt: new Date(user.created_at),
      lastLogin: user.last_login ? new Date(user.last_login) : undefined,
      authMethod: user.auth_method,
      pinCode: user.pin_code,
      pinAttempts: user.pin_attempts,
      pinLockedUntil: user.pin_locked_until ? new Date(user.pin_locked_until) : undefined,
      pinCreatedAt: user.pin_created_at ? new Date(user.pin_created_at) : undefined,
      pinExpiresAt: user.pin_expires_at ? new Date(user.pin_expires_at) : undefined
    }));
  }
  // Suppliers
  static async getSuppliers(): Promise<Supplier[]> {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('name');

    if (error) throw error;

    return data.map(supplier => ({
      id: supplier.id,
      name: supplier.name,
      contactPerson: supplier.contact_person,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address,
      products: supplier.products || [],
      isActive: supplier.is_active,
      createdAt: new Date(supplier.created_at),
      notes: supplier.notes
    }));
  }

  static async createSupplier(supplier: Omit<Supplier, 'id' | 'createdAt'>): Promise<Supplier> {
    const { data, error } = await supabase
      .from('suppliers')
      .insert({
        name: supplier.name,
        contact_person: supplier.contactPerson,
        email: supplier.email,
        phone: supplier.phone,
        address: supplier.address,
        products: supplier.products,
        is_active: supplier.isActive,
        notes: supplier.notes
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      name: data.name,
      contactPerson: data.contact_person,
      email: data.email,
      phone: data.phone,
      address: data.address,
      products: data.products || [],
      isActive: data.is_active,
      createdAt: new Date(data.created_at),
      notes: data.notes
    };
  }

  static async updateSupplier(id: string, supplier: Partial<Supplier>): Promise<void> {
    const updateData: any = {};
    
    if (supplier.name !== undefined) updateData.name = supplier.name;
    if (supplier.contactPerson !== undefined) updateData.contact_person = supplier.contactPerson;
    if (supplier.email !== undefined) updateData.email = supplier.email;
    if (supplier.phone !== undefined) updateData.phone = supplier.phone;
    if (supplier.address !== undefined) updateData.address = supplier.address;
    if (supplier.products !== undefined) updateData.products = supplier.products;
    if (supplier.isActive !== undefined) updateData.is_active = supplier.isActive;
    if (supplier.notes !== undefined) updateData.notes = supplier.notes;

    const { error } = await supabase
      .from('suppliers')
      .update(updateData)
      .eq('id', id);

    if (error) throw error;
  }

  // Restock Orders
  static async getRestockOrders(): Promise<RestockOrder[]> {
    const { data, error } = await supabase
      .from('restock_orders')
      .select('*')
      .order('order_date', { ascending: false });

    if (error) throw error;

    return data.map(order => ({
      id: order.id,
      supplierId: order.supplier_id,
      items: order.items,
      status: order.status,
      orderDate: new Date(order.order_date),
      expectedDate: order.expected_date ? new Date(order.expected_date) : undefined,
      receivedDate: order.received_date ? new Date(order.received_date) : undefined,
      totalCost: parseFloat(order.total_cost),
      notes: order.notes
    }));
  }

  static async createRestockOrder(order: RestockOrder, userId?: string): Promise<void> {
    const { error } = await supabase
      .from('restock_orders')
      .insert({
        id: order.id,
        supplier_id: order.supplierId,
        user_id: userId,
        items: order.items,
        status: order.status,
        order_date: order.orderDate.toISOString(),
        expected_date: order.expectedDate?.toISOString(),
        received_date: order.receivedDate?.toISOString(),
        total_cost: order.totalCost,
        notes: order.notes
      });

    if (error) throw error;
  }

  static async updateRestockOrderStatus(
    orderId: string, 
    status: RestockOrder['status'], 
    receivedDate?: Date
  ): Promise<void> {
    const updateData: any = { status };
    if (receivedDate) {
      updateData.received_date = receivedDate.toISOString();
    }

    const { error } = await supabase
      .from('restock_orders')
      .update(updateData)
      .eq('id', orderId);

    if (error) throw error;
  }

  // Cash Drawer
  static async getCashDrawerSessions(): Promise<CashDrawerSession[]> {
    const { data: sessionsData, error: sessionsError } = await supabase
      .from('cash_drawer_sessions')
      .select('*')
      .order('start_time', { ascending: false });

    if (sessionsError) throw sessionsError;

    const { data: entriesData, error: entriesError } = await supabase
      .from('cash_drawer_entries')
      .select('*')
      .order('timestamp', { ascending: true });

    if (entriesError) throw entriesError;

    return sessionsData.map(session => ({
      id: session.id,
      userId: session.user_id || 'unknown',
      startTime: new Date(session.start_time),
      endTime: session.end_time ? new Date(session.end_time) : undefined,
      openingBalance: session.opening_balance,
      closingBalance: session.closing_balance,
      isActive: session.is_active,
      entries: entriesData
        .filter(entry => entry.session_id === session.id)
        .map(entry => ({
          id: entry.id,
          timestamp: new Date(entry.timestamp),
          type: entry.entry_type,
          amount: parseFloat(entry.amount),
          paymentMethod: entry.payment_method,
          description: entry.description,
          transactionId: entry.transaction_id,
          userId: entry.user_id || 'unknown',
          runningBalance: parseFloat(entry.running_balance)
        }))
    }));
  }

  static async createCashDrawerSession(session: CashDrawerSession, userId?: string): Promise<void> {
    const { error } = await supabase
      .from('cash_drawer_sessions')
      .insert({
        id: session.id,
        user_id: userId,
        start_time: session.startTime.toISOString(),
        end_time: session.endTime?.toISOString(),
        opening_balance: session.openingBalance,
        closing_balance: session.closingBalance,
        is_active: session.isActive
      });

    if (error) throw error;
  }

  static async upsertCashDrawerSession(session: CashDrawerSession, userId?: string): Promise<void> {
    const { error } = await supabase
      .from('cash_drawer_sessions')
      .upsert({
        id: session.id,
        user_id: userId,
        start_time: session.startTime.toISOString(),
        end_time: session.endTime?.toISOString(),
        opening_balance: session.openingBalance,
        closing_balance: session.closingBalance,
        is_active: session.isActive
      });

    if (error) throw error;
  }

  static async createCashDrawerEntry(entry: CashDrawerEntry & { sessionId?: string }): Promise<void> {
    const { error } = await supabase
      .from('cash_drawer_entries')
      .insert({
        id: entry.id,
        session_id: entry.sessionId,
        user_id: entry.userId,
        transaction_id: entry.transactionId,
        timestamp: entry.timestamp.toISOString(),
        entry_type: entry.type,
        amount: entry.amount,
        payment_method: entry.paymentMethod,
        description: entry.description,
        running_balance: entry.runningBalance
      });

    if (error) throw error;
  }

  // Daily Stock Records
  static async createDailyStockRecord(record: DailyStockRecord): Promise<void> {
    const { error } = await supabase
      .from('daily_stock_records')
      .upsert({
        id: record.id,
        product_id: record.productId,
        date: record.date.toISOString().split('T')[0],
        opening_stock: record.openingStock,
        closing_stock: record.closingStock,
        stock_movements: record.stockMovements
      });

    if (error) throw error;
  }

  // Analytics Functions
  static async getDailySalesSummary(date: Date): Promise<any> {
    const { data, error } = await supabase.rpc('get_daily_sales_summary', {
      target_date: date.toISOString().split('T')[0]
    });

    if (error) throw error;
    return data[0] || null;
  }

  static async getLowStockProducts(): Promise<any[]> {
    const { data, error } = await supabase.rpc('get_low_stock_products');

    if (error) throw error;
    return data || [];
  }

  static async getProductSalesAnalytics(startDate?: Date, endDate?: Date): Promise<any[]> {
    const { data, error } = await supabase.rpc('get_product_sales_analytics', {
      start_date: startDate?.toISOString(),
      end_date: endDate?.toISOString()
    });

    if (error) throw error;
    return data || [];
  }

  // Business Expenses
  static async getBusinessExpenses(): Promise<any[]> {
    const { data, error } = await supabase
      .from('business_expenses')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(expense => ({
      id: expense.id,
      name: expense.name,
      amount: parseFloat(expense.amount),
      frequency: expense.frequency,
      category: expense.category,
      isActive: expense.is_active,
      createdAt: new Date(expense.created_at),
      notes: expense.notes
    }));
  }

  static async createBusinessExpense(expense: any): Promise<any> {
    const { data, error } = await supabase
      .from('business_expenses')
      .insert({
        name: expense.name,
        amount: expense.amount,
        frequency: expense.frequency,
        category: expense.category,
        is_active: expense.isActive,
        notes: expense.notes
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      name: data.name,
      amount: parseFloat(data.amount),
      frequency: data.frequency,
      category: data.category,
      isActive: data.is_active,
      createdAt: new Date(data.created_at),
      notes: data.notes
    };
  }

  static async updateBusinessExpense(id: string, updates: any): Promise<void> {
    const updateData: any = {};
    
    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.amount !== undefined) updateData.amount = updates.amount;
    if (updates.frequency !== undefined) updateData.frequency = updates.frequency;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.isActive !== undefined) updateData.is_active = updates.isActive;
    if (updates.notes !== undefined) updateData.notes = updates.notes;

    const { error } = await supabase
      .from('business_expenses')
      .update(updateData)
      .eq('id', id);

    if (error) throw error;
  }

  static async deleteBusinessExpense(id: string): Promise<void> {
    const { error } = await supabase
      .from('business_expenses')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  // Tax Settings
  static async getTaxSettings(): Promise<any> {
    const { data, error } = await supabase
      .from('tax_settings')
      .select('*')
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No tax settings found, return default
        return {
          id: crypto.randomUUID(),
          turnoverTaxRate: 1.5,
          vatRates: { standard: 16, reduced: 8, zero: 0 },
          turnoverTaxThreshold: 1000000,
          isVatRegistered: true,
          partnerSharePercentage: 0,
          metadata: { partners: [] }
        };
      }
      throw error;
    }

    return {
      id: data.id,
      turnoverTaxRate: parseFloat(data.turnover_tax_rate),
      vatRates: data.vat_rates,
      turnoverTaxThreshold: parseFloat(data.turnover_tax_threshold),
      isVatRegistered: data.is_vat_registered,
      partnerSharePercentage: parseFloat(data.partner_share_percentage),
      metadata: data.metadata
    };
  }

  static async saveTaxSettings(settings: any): Promise<void> {
    // Ensure we have a valid settings object with metadata
    const settingsData = {
      id: settings.id || crypto.randomUUID(),
      turnover_tax_rate: settings.turnoverTaxRate || 1.5,
      vat_rates: settings.vatRates || { standard: 16, reduced: 8, zero: 0 },
      turnover_tax_threshold: settings.turnoverTaxThreshold || 1000000,
      is_vat_registered: settings.isVatRegistered !== undefined ? settings.isVatRegistered : true,
      partner_share_percentage: settings.partnerSharePercentage || 0,
      metadata: settings.metadata || { partners: [] }
    };

    console.log('Saving tax settings to Supabase:', settingsData);

    const { error } = await supabase
      .from('tax_settings')
      .upsert(settingsData, {
        onConflict: 'id'
      });

    if (error) {
      console.error('Failed to save tax settings:', error);
      throw error;
    }
    
    console.log('Tax settings saved successfully');
  }

  // Storage - Product Images
  static async uploadProductImage(file: File, productId: string): Promise<string> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${productId}-${Date.now()}.${fileExt}`;
    const filePath = `products/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('products')
      .upload(filePath, file);

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      throw new Error(`Failed to upload image: ${uploadError.message}`);
    }

    const { data } = supabase.storage
      .from('products')
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  // Shop Settings
  static async getShopSettings(): Promise<any> {
    const { data, error } = await supabase
      .from('shop_settings')
      .select('*')
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No shop settings found, return default
        return {
          id: crypto.randomUUID(),
          shopName: 'Sawahil POS',
          shopDescription: 'Professional Point of Sale System',
          address: '',
          phone: '',
          email: '',
          logo: '',
          createdAt: new Date(),
          updatedAt: new Date()
        };
      }
      throw error;
    }

    return {
      id: data.id,
      shopName: data.shop_name,
      shopDescription: data.shop_description,
      address: data.address,
      phone: data.phone,
      email: data.email,
      logo: data.logo,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  }

  static async saveShopSettings(settings: any): Promise<void> {
    // Ensure we have a valid settings object
    const settingsData = {
      id: settings.id || crypto.randomUUID(),
      shop_name: settings.shopName,
      shop_description: settings.shopDescription,
      address: settings.address || null,
      phone: settings.phone || null,
      email: settings.email || null,
      logo: settings.logo || null
    };

    console.log('Saving shop settings to Supabase:', settingsData);

    const { error } = await supabase
      .from('shop_settings')
      .upsert(settingsData, {
        onConflict: 'id'
      });

    if (error) {
      console.error('Failed to save shop settings:', error);
      throw error;
    }
    
    console.log('Shop settings saved successfully');
  }

  // Employees
  static async getEmployees(): Promise<Employee[]> {
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(emp => ({
      id: emp.id,
      employeeId: emp.employee_id,
      firstName: emp.first_name,
      lastName: emp.last_name,
      email: emp.email,
      phone: emp.phone,
      position: emp.position,
      department: emp.department,
      salary: parseFloat(emp.salary),
      hireDate: new Date(emp.hire_date),
      isActive: emp.is_active,
      address: emp.address,
      emergencyContact: emp.emergency_contact,
      bankDetails: emp.bank_details,
      documents: [], // Will be loaded separately
      performanceReviews: [], // Will be loaded separately
      leaveRecords: [], // Will be loaded separately
      createdAt: new Date(emp.created_at),
      notes: emp.notes
    }));
  }

  static async createEmployee(employee: Employee): Promise<Employee> {
    const { data, error } = await supabase
      .from('employees')
      .insert({
        employee_id: employee.employeeId,
        first_name: employee.firstName,
        last_name: employee.lastName,
        email: employee.email,
        phone: employee.phone,
        position: employee.position,
        department: employee.department,
        salary: employee.salary,
        hire_date: employee.hireDate.toISOString().split('T')[0],
        is_active: employee.isActive,
        address: employee.address,
        emergency_contact: employee.emergencyContact,
        bank_details: employee.bankDetails,
        notes: employee.notes
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      employeeId: data.employee_id,
      firstName: data.first_name,
      lastName: data.last_name,
      email: data.email,
      phone: data.phone,
      position: data.position,
      department: data.department,
      salary: parseFloat(data.salary),
      hireDate: new Date(data.hire_date),
      isActive: data.is_active,
      address: data.address,
      emergencyContact: data.emergency_contact,
      bankDetails: data.bank_details,
      documents: [],
      performanceReviews: [],
      leaveRecords: [],
      createdAt: new Date(data.created_at),
      notes: data.notes
    };
  }

  static async updateEmployee(id: string, employee: Partial<Employee>): Promise<void> {
    const updateData: any = {};
    
    if (employee.employeeId !== undefined) updateData.employee_id = employee.employeeId;
    if (employee.firstName !== undefined) updateData.first_name = employee.firstName;
    if (employee.lastName !== undefined) updateData.last_name = employee.lastName;
    if (employee.email !== undefined) updateData.email = employee.email;
    if (employee.phone !== undefined) updateData.phone = employee.phone;
    if (employee.position !== undefined) updateData.position = employee.position;
    if (employee.department !== undefined) updateData.department = employee.department;
    if (employee.salary !== undefined) updateData.salary = employee.salary;
    if (employee.hireDate !== undefined) updateData.hire_date = employee.hireDate.toISOString().split('T')[0];
    if (employee.isActive !== undefined) updateData.is_active = employee.isActive;
    if (employee.address !== undefined) updateData.address = employee.address;
    if (employee.emergencyContact !== undefined) updateData.emergency_contact = employee.emergencyContact;
    if (employee.bankDetails !== undefined) updateData.bank_details = employee.bankDetails;
    if (employee.notes !== undefined) updateData.notes = employee.notes;

    const { error } = await supabase
      .from('employees')
      .update(updateData)
      .eq('id', id);

    if (error) throw error;
  }

  // Employee Documents
  static async getEmployeeDocuments(): Promise<EmployeeDocument[]> {
    const { data, error } = await supabase
      .from('employee_documents')
      .select('*')
      .order('uploaded_at', { ascending: false });

    if (error) throw error;

    return data.map(doc => ({
      id: doc.id,
      type: doc.document_type,
      name: doc.document_name,
      url: doc.document_url,
      uploadedAt: new Date(doc.uploaded_at),
      uploadedBy: doc.uploaded_by
    }));
  }

  static async uploadEmployeeDocument(file: File, employeeId: string, documentType: string): Promise<string> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${employeeId}-${documentType}-${Date.now()}.${fileExt}`;
    const filePath = `employee-documents/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('employee-documents')
      .upload(filePath, file);

    if (uploadError) {
      console.error('Document upload error:', uploadError);
      throw new Error(`Failed to upload document: ${uploadError.message}`);
    }

    const { data } = supabase.storage
      .from('employee-documents')
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  static async createEmployeeDocument(employeeId: string, document: EmployeeDocument): Promise<void> {
    const { error } = await supabase
      .from('employee_documents')
      .insert({
        id: document.id,
        employee_id: employeeId,
        document_type: document.type,
        document_name: document.name,
        document_url: document.url,
        uploaded_at: document.uploadedAt.toISOString(),
        uploaded_by: document.uploadedBy
      });

    if (error) throw error;
  }

  // Performance Reviews
  static async getPerformanceReviews(): Promise<PerformanceReview[]> {
    const { data, error } = await supabase
      .from('performance_reviews')
      .select('*')
      .order('review_date', { ascending: false });

    if (error) throw error;

    return data.map(review => ({
      id: review.id,
      employeeId: review.employee_id,
      reviewDate: new Date(review.review_date),
      reviewPeriod: review.review_period,
      overallRating: review.overall_rating,
      strengths: review.strengths,
      areasForImprovement: review.areas_for_improvement,
      goals: review.goals,
      reviewedBy: review.reviewed_by,
      comments: review.comments
    }));
  }

  static async createPerformanceReview(review: PerformanceReview): Promise<void> {
    const { error } = await supabase
      .from('performance_reviews')
      .insert({
        id: review.id,
        employee_id: review.employeeId,
        review_date: review.reviewDate.toISOString().split('T')[0],
        review_period: review.reviewPeriod,
        overall_rating: review.overallRating,
        strengths: review.strengths,
        areas_for_improvement: review.areasForImprovement,
        goals: review.goals,
        reviewed_by: review.reviewedBy,
        comments: review.comments
      });

    if (error) throw error;
  }

  // Leave Records
  static async getLeaveRecords(): Promise<LeaveRecord[]> {
    const { data, error } = await supabase
      .from('leave_records')
      .select('*')
      .order('start_date', { ascending: false });

    if (error) throw error;

    return data.map(leave => ({
      id: leave.id,
      employeeId: leave.employee_id,
      leaveType: leave.leave_type,
      startDate: new Date(leave.start_date),
      endDate: new Date(leave.end_date),
      days: leave.days,
      status: leave.status,
      reason: leave.reason,
      approvedBy: leave.approved_by,
      approvedAt: leave.approved_at ? new Date(leave.approved_at) : undefined,
      notes: leave.notes
    }));
  }

  static async createLeaveRecord(leave: LeaveRecord): Promise<void> {
    const { error } = await supabase
      .from('leave_records')
      .insert({
        id: leave.id,
        employee_id: leave.employeeId,
        leave_type: leave.leaveType,
        start_date: leave.startDate.toISOString().split('T')[0],
        end_date: leave.endDate.toISOString().split('T')[0],
        days: leave.days,
        status: leave.status,
        reason: leave.reason,
        approved_by: leave.approvedBy,
        approved_at: leave.approvedAt?.toISOString(),
        notes: leave.notes
      });

    if (error) throw error;
  }

  static async updateLeaveRecord(id: string, updates: Partial<LeaveRecord>): Promise<void> {
    const updateData: any = {};
    
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.approvedBy !== undefined) updateData.approved_by = updates.approvedBy;
    if (updates.approvedAt !== undefined) updateData.approved_at = updates.approvedAt.toISOString();
    if (updates.notes !== undefined) updateData.notes = updates.notes;

    const { error } = await supabase
      .from('leave_records')
      .update(updateData)
      .eq('id', id);

    if (error) throw error;
  }

  // Employee Statistics
  static async getEmployeeStatistics(): Promise<any> {
    const employees = await this.getEmployees();
    const performanceReviews = await this.getPerformanceReviews();
    const leaveRecords = await this.getLeaveRecords();

    return {
      totalEmployees: employees.length,
      activeEmployees: employees.filter(e => e.isActive).length,
      averageSalary: employees.reduce((sum, e) => sum + e.salary, 0) / employees.length,
      departmentBreakdown: employees.reduce((acc, emp) => {
        acc[emp.department] = (acc[emp.department] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      pendingLeaveRequests: leaveRecords.filter(l => l.status === 'pending').length,
      averagePerformanceRating: performanceReviews.length > 0 
        ? performanceReviews.reduce((sum, r) => sum + r.overallRating, 0) / performanceReviews.length 
        : 0
    };
  }

  // Trusted Customers
  static async getTrustedCustomers(): Promise<TrustedCustomer[]> {
    const { data, error } = await supabase
      .from('trusted_customers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(customer => ({
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      address: customer.address,
      creditLimit: parseFloat(customer.credit_limit),
      currentBalance: parseFloat(customer.current_balance),
      isActive: customer.is_active,
      createdAt: new Date(customer.created_at),
      notes: customer.notes
    }));
  }

  static async getTrustedCustomerById(id: string): Promise<TrustedCustomer | null> {
    const { data, error } = await supabase
      .from('trusted_customers')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }

    return {
      id: data.id,
      name: data.name,
      phone: data.phone,
      email: data.email,
      address: data.address,
      creditLimit: parseFloat(data.credit_limit),
      currentBalance: parseFloat(data.current_balance),
      isActive: data.is_active,
      createdAt: new Date(data.created_at),
      notes: data.notes
    };
  }

  static async createTrustedCustomer(customer: TrustedCustomer): Promise<TrustedCustomer> {
    const { data, error } = await supabase
      .from('trusted_customers')
      .insert({
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        address: customer.address,
        credit_limit: customer.creditLimit,
        current_balance: customer.currentBalance,
        is_active: customer.isActive,
        notes: customer.notes
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      name: data.name,
      phone: data.phone,
      email: data.email,
      address: data.address,
      creditLimit: parseFloat(data.credit_limit),
      currentBalance: parseFloat(data.current_balance),
      isActive: data.is_active,
      createdAt: new Date(data.created_at),
      notes: data.notes
    };
  }

  static async updateTrustedCustomer(id: string, customer: Partial<TrustedCustomer>): Promise<void> {
    const updateData: any = {};
    
    if (customer.name !== undefined) updateData.name = customer.name;
    if (customer.phone !== undefined) updateData.phone = customer.phone;
    if (customer.email !== undefined) updateData.email = customer.email;
    if (customer.address !== undefined) updateData.address = customer.address;
    if (customer.creditLimit !== undefined) updateData.credit_limit = customer.creditLimit;
    if (customer.currentBalance !== undefined) updateData.current_balance = customer.currentBalance;
    if (customer.isActive !== undefined) updateData.is_active = customer.isActive;
    if (customer.notes !== undefined) updateData.notes = customer.notes;

    const { error } = await supabase
      .from('trusted_customers')
      .update(updateData)
      .eq('id', id);

    if (error) throw error;
  }

  // Credit Sales
  static async getCreditSales(): Promise<CreditSale[]> {
    const { data, error } = await supabase
      .from('credit_sales')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(sale => ({
      id: sale.id,
      customerId: sale.customer_id,
      customerName: '', // Will be populated by caller
      customerPhone: '', // Will be populated by caller
      customerEmail: undefined, // Will be populated by caller
      transactionId: sale.transaction_id,
      amount: parseFloat(sale.amount),
      dueDate: new Date(sale.due_date),
      status: sale.status,
      createdAt: new Date(sale.created_at),
      createdBy: sale.created_by,
      payments: [], // Will be populated by caller
      notes: sale.notes
    }));
  }

  static async createCreditSale(sale: any): Promise<void> {
    const { error } = await supabase
      .from('credit_sales')
      .insert({
        id: sale.id,
        customer_id: sale.customerId,
        transaction_id: sale.transactionId,
        amount: sale.amount,
        due_date: sale.dueDate.toISOString().split('T')[0],
        status: sale.status,
        created_by: sale.createdBy,
        notes: sale.notes
      });

    if (error) throw error;
  }

  // Credit Payments
  static async getCreditPayments(): Promise<CreditPayment[]> {
    const { data, error } = await supabase
      .from('credit_payments')
      .select('*')
      .order('payment_date', { ascending: false });

    if (error) throw error;

    return data.map(payment => ({
      id: payment.id,
      creditSaleId: payment.credit_sale_id,
      amount: parseFloat(payment.amount),
      paymentMethod: payment.payment_method,
      paymentDate: new Date(payment.payment_date),
      receivedBy: payment.received_by,
      notes: payment.notes
    }));
  }

  static async createCreditPayment(payment: CreditPayment): Promise<void> {
    const { error } = await supabase
      .from('credit_payments')
      .insert({
        id: payment.id,
        credit_sale_id: payment.creditSaleId,
        amount: payment.amount,
        payment_method: payment.paymentMethod,
        payment_date: payment.paymentDate.toISOString(),
        received_by: payment.receivedBy,
        notes: payment.notes
      });

    if (error) throw error;
  }

  // Refund Transactions
  static async getRefundTransactions(): Promise<RefundTransaction[]> {
    const { data, error } = await supabase
      .from('refund_transactions')
      .select('*')
      .order('processed_at', { ascending: false });

    if (error) throw error;

    return data.map(refund => ({
      id: refund.id,
      originalTransactionId: refund.original_transaction_id,
      refundAmount: parseFloat(refund.refund_amount),
      refundMethod: refund.refund_method,
      reason: refund.reason,
      refundedItems: refund.refunded_items,
      processedBy: refund.processed_by,
      processedAt: new Date(refund.processed_at),
      status: refund.status,
      notes: refund.notes
    }));
  }

  static async createRefundTransaction(refund: RefundTransaction): Promise<void> {
    const { error } = await supabase
      .from('refund_transactions')
      .insert({
        id: refund.id,
        original_transaction_id: refund.originalTransactionId,
        refund_amount: refund.refundAmount,
        refund_method: refund.refundMethod,
        reason: refund.reason,
        refunded_items: refund.refundedItems,
        processed_by: refund.processedBy,
        processed_at: refund.processedAt.toISOString(),
        status: refund.status,
        notes: refund.notes
      });

    if (error) throw error;
  }
}