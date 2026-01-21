import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env file.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false // Using role-based selection instead of auth
  },
  global: {
    headers: {
      'X-Client-Info': 'sawahil-pos'
    }
  }
});

// Database types (you can generate these with Supabase CLI)
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          username: string;
          email: string;
          password_hash: string | null;
          role: 'cashier' | 'manager' | 'admin';
          first_name: string;
          last_name: string;
          is_active: boolean;
          created_at: string;
          last_login: string | null;
          metadata: any;
          auth_method: string;
          pin_code: string | null;
          pin_attempts: number;
          pin_locked_until: string | null;
          pin_created_at: string | null;
          pin_expires_at: string | null;
        };
        Insert: {
          id?: string;
          username: string;
          email: string;
          password_hash?: string | null;
          role?: 'cashier' | 'manager' | 'admin';
          first_name: string;
          last_name: string;
          is_active?: boolean;
          created_at?: string;
          last_login?: string | null;
          metadata?: any;
          auth_method?: string;
          pin_code?: string | null;
          pin_attempts?: number;
          pin_locked_until?: string | null;
          pin_created_at?: string | null;
          pin_expires_at?: string | null;
        };
        Update: {
          id?: string;
          username?: string;
          email?: string;
          password_hash?: string | null;
          role?: 'cashier' | 'manager' | 'admin';
          first_name?: string;
          last_name?: string;
          is_active?: boolean;
          created_at?: string;
          last_login?: string | null;
          metadata?: any;
          auth_method?: string;
          pin_code?: string | null;
          pin_attempts?: number;
          pin_locked_until?: string | null;
          pin_created_at?: string | null;
          pin_expires_at?: string | null;
        };
      };
      products: {
        Row: {
          id: string;
          name: string;
          brand: string;
          category: string;
          size: string;
          sku: string;
          barcode: string;
          price: number;
          cost_price: number;
          stock: number;
          min_stock: number;
          alcohol_content: number | null;
          is_restricted: boolean;
          vat_percentage: number;
          image_url: string | null;
          created_at: string;
          updated_at: string;
          metadata: any;
        };
        Insert: {
          id?: string;
          name: string;
          brand: string;
          category: string;
          size: string;
          sku: string;
          barcode: string;
          price: number;
          cost_price?: number;
          stock?: number;
          min_stock?: number;
          alcohol_content?: number | null;
          is_restricted?: boolean;
          vat_percentage?: number;
          image_url?: string | null;
          created_at?: string;
          updated_at?: string;
          metadata?: any;
        };
        Update: {
          id?: string;
          name?: string;
          brand?: string;
          category?: string;
          size?: string;
          sku?: string;
          barcode?: string;
          price?: number;
          cost_price?: number;
          stock?: number;
          min_stock?: number;
          alcohol_content?: number | null;
          is_restricted?: boolean;
          vat_percentage?: number;
          image_url?: string | null;
          created_at?: string;
          updated_at?: string;
          metadata?: any;
        };
      };
      transactions: {
        Row: {
          id: string;
          user_id: string | null;
          timestamp: string;
          items: any;
          subtotal: number;
          tax: number;
          total: number;
          total_cost: number | null;
          gross_profit: number | null;
          payment_method: 'cash' | 'card' | 'mpesa' | 'split';
          payment_details: any;
          total_discount: number | null;
          discounted_items: number | null;
          customer_age: number | null;
          metadata: any;
        };
        Insert: {
          id: string;
          user_id?: string | null;
          timestamp?: string;
          items: any;
          subtotal: number;
          tax?: number;
          total: number;
          total_cost?: number | null;
          gross_profit?: number | null;
          payment_method: 'cash' | 'card' | 'mpesa' | 'split';
          payment_details?: any;
          total_discount?: number | null;
          discounted_items?: number | null;
          customer_age?: number | null;
          metadata?: any;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          timestamp?: string;
          items?: any;
          subtotal?: number;
          tax?: number;
          total?: number;
          total_cost?: number | null;
          gross_profit?: number | null;
          payment_method?: 'cash' | 'card' | 'mpesa' | 'split';
          payment_details?: any;
          total_discount?: number | null;
          discounted_items?: number | null;
          customer_age?: number | null;
          metadata?: any;
        };
      };
      suppliers: {
        Row: {
          id: string;
          name: string;
          contact_person: string;
          email: string;
          phone: string;
          address: string;
          products: any;
          is_active: boolean;
          created_at: string;
          notes: string | null;
          metadata: any;
        };
        Insert: {
          id?: string;
          name: string;
          contact_person: string;
          email: string;
          phone: string;
          address: string;
          products?: any;
          is_active?: boolean;
          created_at?: string;
          notes?: string | null;
          metadata?: any;
        };
        Update: {
          id?: string;
          name?: string;
          contact_person?: string;
          email?: string;
          phone?: string;
          address?: string;
          products?: any;
          is_active?: boolean;
          created_at?: string;
          notes?: string | null;
          metadata?: any;
        };
      };
      restock_orders: {
        Row: {
          id: string;
          supplier_id: string | null;
          user_id: string | null;
          items: any;
          status: 'pending' | 'ordered' | 'received' | 'cancelled';
          order_date: string;
          expected_date: string | null;
          received_date: string | null;
          total_cost: number;
          notes: string | null;
          metadata: any;
        };
        Insert: {
          id: string;
          supplier_id?: string | null;
          user_id?: string | null;
          items?: any;
          status?: 'pending' | 'ordered' | 'received' | 'cancelled';
          order_date?: string;
          expected_date?: string | null;
          received_date?: string | null;
          total_cost: number;
          notes?: string | null;
          metadata?: any;
        };
        Update: {
          id?: string;
          supplier_id?: string | null;
          user_id?: string | null;
          items?: any;
          status?: 'pending' | 'ordered' | 'received' | 'cancelled';
          order_date?: string;
          expected_date?: string | null;
          received_date?: string | null;
          total_cost?: number;
          notes?: string | null;
          metadata?: any;
        };
      };
      stock_movements: {
        Row: {
          id: string;
          product_id: string | null;
          user_id: string | null;
          transaction_id: string | null;
          movement_type: 'sale' | 'restock' | 'adjustment' | 'return' | 'damage';
          quantity: number;
          reason: string | null;
          timestamp: string;
          metadata: any;
        };
        Insert: {
          id?: string;
          product_id?: string | null;
          user_id?: string | null;
          transaction_id?: string | null;
          movement_type: 'sale' | 'restock' | 'adjustment' | 'return' | 'damage';
          quantity: number;
          reason?: string | null;
          timestamp?: string;
          metadata?: any;
        };
        Update: {
          id?: string;
          product_id?: string | null;
          user_id?: string | null;
          transaction_id?: string | null;
          movement_type?: 'sale' | 'restock' | 'adjustment' | 'return' | 'damage';
          quantity?: number;
          reason?: string | null;
          timestamp?: string;
          metadata?: any;
        };
      };
      cash_drawer_sessions: {
        Row: {
          id: string;
          user_id: string | null;
          start_time: string;
          end_time: string | null;
          opening_balance: any;
          closing_balance: any | null;
          is_active: boolean;
          metadata: any;
        };
        Insert: {
          id: string;
          user_id?: string | null;
          start_time?: string;
          end_time?: string | null;
          opening_balance?: any;
          closing_balance?: any | null;
          is_active?: boolean;
          metadata?: any;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          start_time?: string;
          end_time?: string | null;
          opening_balance?: any;
          closing_balance?: any | null;
          is_active?: boolean;
          metadata?: any;
        };
      };
      cash_drawer_entries: {
        Row: {
          id: string;
          session_id: string | null;
          user_id: string | null;
          transaction_id: string | null;
          timestamp: string;
          entry_type: 'opening' | 'sale' | 'expense' | 'deposit' | 'withdrawal' | 'closing';
          amount: number;
          payment_method: 'cash' | 'card' | 'mpesa';
          description: string;
          running_balance: number;
          metadata: any;
        };
        Insert: {
          id: string;
          session_id?: string | null;
          user_id?: string | null;
          transaction_id?: string | null;
          timestamp?: string;
          entry_type: 'opening' | 'sale' | 'expense' | 'deposit' | 'withdrawal' | 'closing';
          amount: number;
          payment_method: 'cash' | 'card' | 'mpesa';
          description: string;
          running_balance: number;
          metadata?: any;
        };
        Update: {
          id?: string;
          session_id?: string | null;
          user_id?: string | null;
          transaction_id?: string | null;
          timestamp?: string;
          entry_type?: 'opening' | 'sale' | 'expense' | 'deposit' | 'withdrawal' | 'closing';
          amount?: number;
          payment_method?: 'cash' | 'card' | 'mpesa';
          description?: string;
          running_balance?: number;
          metadata?: any;
        };
      };
      daily_stock_records: {
        Row: {
          id: string;
          product_id: string | null;
          date: string;
          opening_stock: number;
          closing_stock: number;
          stock_movements: any;
          metadata: any;
        };
        Insert: {
          id: string;
          product_id?: string | null;
          date: string;
          opening_stock?: number;
          closing_stock?: number;
          stock_movements?: any;
          metadata?: any;
        };
        Update: {
          id?: string;
          product_id?: string | null;
          date?: string;
          opening_stock?: number;
          closing_stock?: number;
          stock_movements?: any;
          metadata?: any;
        };
      };
      business_expenses: {
        Row: {
          id: string;
          name: string;
          amount: number;
          frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
          category: 'rent' | 'utilities' | 'licenses' | 'salaries' | 'other';
          is_active: boolean;
          created_at: string;
          updated_at: string;
          notes: string | null;
          metadata: any;
        };
        Insert: {
          id?: string;
          name: string;
          amount: number;
          frequency?: 'daily' | 'weekly' | 'monthly' | 'yearly';
          category?: 'rent' | 'utilities' | 'licenses' | 'salaries' | 'other';
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          notes?: string | null;
          metadata?: any;
        };
        Update: {
          id?: string;
          name?: string;
          amount?: number;
          frequency?: 'daily' | 'weekly' | 'monthly' | 'yearly';
          category?: 'rent' | 'utilities' | 'licenses' | 'salaries' | 'other';
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          notes?: string | null;
          metadata?: any;
        };
      };
      tax_settings: {
        Row: {
          id: string;
          turnover_tax_rate: number;
          vat_rates: any;
          turnover_tax_threshold: number;
          is_vat_registered: boolean;
          partner_share_percentage: number;
          created_at: string;
          updated_at: string;
          metadata: any;
        };
        Insert: {
          id?: string;
          turnover_tax_rate?: number;
          vat_rates?: any;
          turnover_tax_threshold?: number;
          is_vat_registered?: boolean;
          partner_share_percentage?: number;
          created_at?: string;
          updated_at?: string;
          metadata?: any;
        };
        Update: {
          id?: string;
          turnover_tax_rate?: number;
          vat_rates?: any;
          turnover_tax_threshold?: number;
          is_vat_registered?: boolean;
          partner_share_percentage?: number;
          created_at?: string;
          updated_at?: string;
          metadata?: any;
        };
      };
    };
    audit_logs: {
      Row: {
        id: string;
        timestamp: string;
        user_id: string | null;
        user_role: string;
        user_name: string;
        action: 'create' | 'update' | 'delete';
        entity_type: 'product' | 'user' | 'supplier' | 'restock_order' | 'transaction' | 'cash_drawer' | 'expense' | 'settings';
        entity_id: string;
        entity_name: string;
        changes: any;
        ip_address: string | null;
        user_agent: string | null;
        severity: 'low' | 'medium' | 'high' | 'critical';
        description: string;
        metadata: any;
        created_at: string;
      };
      Insert: {
        id?: string;
        timestamp?: string;
        user_id?: string | null;
        user_role: string;
        user_name: string;
        action: 'create' | 'update' | 'delete';
        entity_type: 'product' | 'user' | 'supplier' | 'restock_order' | 'transaction' | 'cash_drawer' | 'expense' | 'settings';
        entity_id: string;
        entity_name: string;
        changes?: any;
        ip_address?: string | null;
        user_agent?: string | null;
        severity?: 'low' | 'medium' | 'high' | 'critical';
        description: string;
        metadata?: any;
        created_at?: string;
      };
      Update: {
        id?: string;
        timestamp?: string;
        user_id?: string | null;
        user_role?: string;
        user_name?: string;
        action?: 'create' | 'update' | 'delete';
        entity_type?: 'product' | 'user' | 'supplier' | 'restock_order' | 'transaction' | 'cash_drawer' | 'expense' | 'settings';
        entity_id?: string;
        entity_name?: string;
        changes?: any;
        ip_address?: string | null;
        user_agent?: string | null;
        severity?: 'low' | 'medium' | 'high' | 'critical';
        description?: string;
        metadata?: any;
        created_at?: string;
      };
    };
    suspicious_activities: {
      Row: {
        id: string;
        timestamp: string;
        user_id: string;
        user_name: string;
        activity_type: 'bulk_price_change' | 'stock_manipulation' | 'large_discount' | 'frequent_edits' | 'unusual_hours' | 'high_value_transaction';
        description: string;
        severity: 'medium' | 'high' | 'critical';
        related_audit_ids: any;
        is_resolved: boolean;
        resolved_by: string | null;
        resolved_at: string | null;
        notes: string | null;
        metadata: any;
        created_at: string;
      };
      Insert: {
        id?: string;
        timestamp?: string;
        user_id: string;
        user_name: string;
        activity_type: 'bulk_price_change' | 'stock_manipulation' | 'large_discount' | 'frequent_edits' | 'unusual_hours' | 'high_value_transaction';
        description: string;
        severity?: 'medium' | 'high' | 'critical';
        related_audit_ids?: any;
        is_resolved?: boolean;
        resolved_by?: string | null;
        resolved_at?: string | null;
        notes?: string | null;
        metadata?: any;
        created_at?: string;
      };
      Update: {
        id?: string;
        timestamp?: string;
        user_id?: string;
        user_name?: string;
        activity_type?: 'bulk_price_change' | 'stock_manipulation' | 'large_discount' | 'frequent_edits' | 'unusual_hours' | 'high_value_transaction';
        description?: string;
        severity?: 'medium' | 'high' | 'critical';
        related_audit_ids?: any;
        is_resolved?: boolean;
        resolved_by?: string | null;
        resolved_at?: string | null;
        notes?: string | null;
        metadata?: any;
        created_at?: string;
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_low_stock_products: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          name: string;
          brand: string;
          current_stock: number;
          min_stock: number;
          stock_value: number;
        }[];
      };
      get_daily_sales_summary: {
        Args: { target_date: string };
        Returns: {
          transaction_count: number;
          total_sales: number;
          total_cost: number;
          total_profit: number;
          total_tax: number;
          total_discount: number;
          cash_sales: number;
          card_sales: number;
          mpesa_sales: number;
        }[];
      };
      update_product_stock: {
        Args: {
          target_product_id: string;
          quantity_change: number;
          movement_reason?: string;
          movement_user_id?: string;
        };
        Returns: boolean;
      };
      get_user_transactions: {
        Args: {
          target_user_id: string;
          start_date?: string;
          end_date?: string;
        };
        Returns: {
          id: string;
          timestamp: string;
          total: number;
          payment_method: string;
          items_count: number;
        }[];
      };
      get_product_sales_analytics: {
        Args: {
          start_date?: string;
          end_date?: string;
        };
        Returns: {
          product_id: string;
          product_name: string;
          brand: string;
          total_quantity_sold: number;
          total_revenue: number;
          total_cost: number;
          total_profit: number;
          avg_selling_price: number;
        }[];
      };
      get_audit_statistics: {
        Args: {
          start_date?: string;
          end_date?: string;
        };
        Returns: any;
      };
      get_user_activity_summary: {
        Args: {
          target_user_id: string;
          days_back?: number;
        };
        Returns: any;
      };
      clean_old_audit_logs: {
        Args: {
          days_to_keep?: number;
        };
        Returns: number;
      };
    };
    Enums: {
      [_ in never]: never;
    };
  };
}