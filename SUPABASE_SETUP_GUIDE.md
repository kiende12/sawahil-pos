# Kilsian Holdings Limited - Supabase Database Setup Guide

## Overview
This guide will help you set up your Supabase database for the Kilsian Holdings Limited business system. The database is designed to work with your existing authentication system while providing all the necessary tables and functions for a complete business management solution.

## 🚀 Quick Setup Steps

### 1. Database Migration
All the SQL migration files have been created in the `supabase/migrations/` folder. You need to run these in your Supabase SQL Editor:

1. **Go to your Supabase Dashboard**: https://hseazbcpzutnybcofffz.supabase.co
2. **Navigate to SQL Editor**
3. **Run each migration file in this order**:
   - `create_users_table.sql`
   - `create_products_table.sql`
   - `create_transactions_table.sql`
   - `create_suppliers_table.sql`
   - `create_restock_orders_table.sql`
   - `create_stock_movements_table.sql`
   - `create_cash_drawer_sessions_table.sql`
   - `create_daily_stock_records_table.sql`
   - `create_database_functions.sql`
   - `create_profit_analysis_tables.sql`
   - `create_storage_buckets.sql` (for product image uploads)
   - `create_audit_tables.sql` (for security & audit system)
   - `create_credit_sales_tables.sql` (for credit sales and trusted customers)
   - `create_refund_tables.sql` (for refund and returns management)
   - `create_hr_tables.sql` (for human resources management)
   - `remove_authentication.sql` (removes auth dependencies)

### 2. Storage Setup (Required for Product Images)
After running the database migrations, you need to set up storage for product images:

1. **Run the storage migration**: Execute `create_storage_buckets.sql` in the SQL Editor
2. **Verify storage setup**: Go to Storage > Buckets in your Supabase dashboard
3. **Check the `products` bucket**: You should see a new bucket called "products"
4. **Test image upload**: Try uploading a product image in the app

**Important**: Without this storage setup, product image uploads will fail with the error "Storage bucket not set up".

### 3. Environment Configuration
Your `.env` file has been updated with your Supabase credentials:
```env
VITE_SUPABASE_URL=https://hseazbcpzutnybcofffz.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhzZWF6YmNwenV0bnliY29mZmZ6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMwOTM1MzEsImV4cCI6MjA2ODY2OTUzMX0.huJT-M69WpQ8guy9Y-9yri6HJfSr44QeknMTtKsGbvI
```

### 3. Dependencies
The Supabase JavaScript client has been added to your project:
```bash
npm add @supabase/supabase-js@latest
```

## 📊 Database Schema Overview

### Core Tables Created:

1. **users** - User management (compatible with external auth)
2. **products** - Product catalog and inventory
3. **transactions** - Sales transactions
4. **suppliers** - Vendor management
5. **restock_orders** - Purchase orders
6. **stock_movements** - Inventory tracking
7. **cash_drawer_sessions** - Cash management
8. **cash_drawer_entries** - Cash flow entries
9. **daily_stock_records** - Daily stock snapshots
10. **business_expenses** - Business expense tracking
11. **tax_settings** - Tax configuration and partner settings
12. **audit_logs** - Security audit trail
13. **suspicious_activities** - Suspicious activity detection
14. **trusted_customers** - Credit sales customer management
15. **credit_sales** - Credit transaction tracking
16. **credit_payments** - Credit payment history
17. **refund_transactions** - Product returns and refunds
18. **employees** - Employee information management
19. **employee_documents** - Employee document storage
20. **performance_reviews** - Employee performance tracking
21. **leave_records** - Employee leave management

### Database Functions Created:

1. **get_low_stock_products()** - Returns products needing restock
2. **get_daily_sales_summary(date)** - Daily sales analytics
3. **update_product_stock()** - Safe stock updates with tracking
4. **get_user_transactions()** - User transaction history
5. **get_product_sales_analytics()** - Product performance analytics
6. **get_audit_statistics()** - Audit trail analytics
7. **get_user_activity_summary()** - User activity analysis
8. **clean_old_audit_logs()** - Audit log maintenance

## 🔧 Role-Based Access System

The system supports two authentication methods:

### 1. Role Selection (Default)
- Simple role-based access for basic setups
- Users select their role when accessing the system
- No passwords or PINs required

### 2. PIN Authentication (Enhanced Security)
- Administrators can assign PIN codes to users
- Users select their role and enter their PIN
- Cross-device synchronization
- PIN expiration and security features
- Failed attempt tracking and account locking

### Available Roles
- **Admin**: Full system access
- **Manager**: Inventory and reports access
- **Cashier**: POS and basic operations

### Setting Up PIN Authentication
1. **Admin Access**: Log in as Administrator
2. **User Management**: Go to User Management app
3. **Create/Edit User**: When adding or editing users:
   - Fill in user details (name, email, role)
   - Enter a 4-6 digit PIN code
   - Set PIN expiration period (30-365 days)
   - Save the user
4. **User Login**: Users can now log in using their role + PIN

### PIN Security Features
- **Expiration**: PINs expire after set period
- **Failed Attempts**: Account locks after 3 failed attempts
- **Cross-Device**: PIN works on all devices
- **Audit Trail**: All PIN activities are logged
- **Recovery**: Admins can reset PINs anytime
## 🛠️ Using the Supabase Service

A complete `SupabaseService` class has been created in `src/services/supabaseService.ts` with methods for:

- **Products**: CRUD operations, stock management
- **Transactions**: Creating and retrieving sales data
- **Users**: User management (compatible with external auth)
- **Suppliers**: Vendor management
- **Analytics**: Sales reports and insights
- **Stock Management**: Inventory tracking and movements
- **Stock Management**: Inventory tracking and movements
- **Profit Analysis**: Business expenses, tax settings, and profit calculations with cross-device sync
- **Security & Audit**: Complete audit trail with real-time sync and suspicious activity detection

### Example Usage:

```typescript
import { SupabaseService } from './services/supabaseService';

// Get all products
const products = await SupabaseService.getProducts();

// Create a transaction
await SupabaseService.createTransaction(transaction, userId);

// Update stock
await SupabaseService.updateProductStock(productId, -5, 'Sale', userId);

// Get daily sales summary
const summary = await SupabaseService.getDailySalesSummary(new Date());

// Get business expenses
const expenses = await SupabaseService.getBusinessExpenses();

// Get tax settings
const taxSettings = await SupabaseService.getTaxSettings();

// Get audit logs
const auditLogs = await SupabaseService.getAuditLogs();

// Get suspicious activities
const suspiciousActivities = await SupabaseService.getSuspiciousActivities();

// Get trusted customers
const trustedCustomers = await SupabaseService.getTrustedCustomers();

// Get credit sales
const creditSales = await SupabaseService.getCreditSales();

// Get refund transactions
const refunds = await SupabaseService.getRefundTransactions();

// Get employees
const employees = await SupabaseService.getEmployees();

// Get employee statistics
const hrStats = await SupabaseService.getEmployeeStatistics();
```

## 🔒 Security & Row Level Security (RLS)

All tables have RLS enabled with basic policies. You'll need to customize these based on your authentication system:

### Current Policies:
- **Read access**: Generally open (you can restrict based on user roles)
- **Write access**: Generally open (implement role-based restrictions)
- **Audit tables**: Public access enabled (customize based on your security requirements)

### Customizing RLS Policies:
Once you integrate your auth system, update the policies to check user roles:

```sql
-- Example: Restrict product management to managers
CREATE POLICY "Only managers can modify products"
  ON products
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users 
      WHERE users.id = auth.uid() 
      AND users.role IN ('manager', 'admin')
    )
  );
```

## 📈 Sample Data

The migrations include sample data:
- **8 sample products** (liquor store inventory)
- **3 default users** (admin, manager, cashier)
- **3 sample suppliers**
- **Audit system** ready for immediate use

You can modify or remove this sample data as needed.

## 🔄 Data Migration from Local Storage

If you have existing data in localStorage, you can migrate it:

1. **Export current data** using the backup feature
2. **Transform the data** to match Supabase schema
3. **Import using the Supabase service methods**

## 🚨 Important Notes

### Before Going Live:
1. **Update RLS policies** based on your auth system
2. **Remove or update sample data**
3. **Test all functionality** with your auth provider
4. **Set up proper backup procedures**
5. **Configure database backups** in Supabase dashboard
6. **Review audit log retention policies**
7. **Configure suspicious activity alerts**

### Performance Optimization:
- All necessary indexes are created
- Database functions are optimized for common queries
- JSONB fields are used for flexible data storage
- Real-time subscriptions for audit data
- Efficient audit log cleanup functions

### Monitoring:
- Use Supabase dashboard for monitoring
- Set up alerts for low stock items
- Monitor transaction volumes and performance
- Track security events and suspicious activities
- Real-time audit trail monitoring

## 🆘 Troubleshooting

### Common Issues:

1. **Migration Errors**: Run migrations in the correct order
2. **RLS Blocking Queries**: Temporarily disable RLS for testing
3. **Type Mismatches**: Check the TypeScript interfaces in `supabase.ts`

### Getting Help:
- Check Supabase documentation
- Use the SQL Editor for testing queries
- Monitor the Supabase logs for errors

## 🎯 Next Steps

1. **Run all migrations** in your Supabase dashboard
2. **Test the connection** by running the app
3. **Integrate with your auth system**
4. **Customize RLS policies**
5. **Configure audit log retention**
6. **Set up security monitoring alerts**
5. **Deploy and test thoroughly**

Your Kilsian Holdings Limited business system is now ready to use Supabase as its database backend! The system will automatically sync all transactions, inventory changes, user activities, and security events to your Supabase database with real-time synchronization across all devices.