# sawahil pos Business System

A professional, enterprise-grade business management system built with React, TypeScript, Tailwind CSS, and Supabase.

## 🚀 Quick Start

1. **Database Setup**: All migrations are automatically applied when you first access the system
2. **Install Dependencies**: `npm install`
3. **Start Development**: `npm run dev`
4. **Production Build**: `npm run build:prod`
5. **Live Demo**: Visit the deployed application at your Netlify URL

## 🚀 Features

### Core POS Functionality
- **Product Management**: Add, edit, and manage inventory with barcode scanning
- **Shopping Cart**: Intuitive cart with quantity adjustments and real-time calculations
- **Multiple Payment Methods**: Cash, Card, and M-Pesa integration
- **Age Verification**: Built-in age verification for restricted products
- **Receipt Generation**: Professional receipts with VAT breakdown

### Inventory Management
- **Stock Tracking**: Real-time inventory updates with low stock alerts
- **Restock Management**: Supplier management and purchase order tracking
- **Stock Reports**: Detailed inventory reports and movement tracking
- **Product Categories**: Organized product catalog with search functionality

### Business Intelligence
- **Sales Reports**: Comprehensive sales analytics and profit tracking
- **Transaction History**: Complete transaction logs with search and filtering
- **Dashboard Analytics**: Key performance indicators and trends
- **Export Functionality**: Excel/CSV exports for all reports

### User Management
- **Role-Based Access**: Admin, Manager, and Cashier roles with appropriate permissions
- **User Profiles**: Individual user accounts with activity tracking
- **Authentication**: Secure login system with session management

### Advanced Features
- **Cash Drawer Management**: Track cash flow with opening/closing balances
- **Backup System**: Automatic and manual data backups
- **Cloud Sync**: Real-time data synchronization with Supabase
- **Cross-Device Support**: Access from multiple devices with live updates
- **Mobile Responsive**: Touch-friendly interface for tablets and mobile devices
- **Security & Audit**: Complete audit trail with suspicious activity detection
- **Profit Analysis**: Advanced business intelligence and tax management
- **Credit Sales Management**: 
  - Trusted customer database with credit limits
  - Credit transaction tracking and payment history
  - Overdue payment monitoring and alerts
  - Customer credit limit management
- **Refunds & Returns**:
  - Product return processing with reason tracking
  - Partial and full refund capabilities
  - Refund analytics and reporting
  - Integration with inventory management
- **Human Resources**:
  - Complete employee information management
  - Performance review system with ratings
  - Leave request and approval workflow
  - Payroll summary and reporting
  - Emergency contact and bank details management

## 🛠️ Technology Stack

- **Frontend**: React 18 with TypeScript
- **Styling**: Tailwind CSS with responsive design
- **Icons**: Lucide React
- **Build Tool**: Vite
- **State Management**: React Hooks with Supabase integration
- **Database**: Supabase (PostgreSQL) with real-time subscriptions
- **Storage**: Supabase Storage for product images
- **Deployment**: Netlify with automatic builds

## 📦 Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd kilsian-holdings-system
```

2. Install dependencies:
```bash
npm install
```

3. Environment Configuration:
```bash
# Environment variables are pre-configured
# Database migrations are applied automatically
# No additional setup required for basic usage
```

4. Start the development server:
```bash
npm run dev
```

5. Build for production:
```bash
npm run build:prod
```

## 🔧 Configuration

### Database Configuration
The system is pre-configured with Supabase and includes:
- Automatic database migrations
- Real-time data synchronization
- Secure row-level security policies
- Automatic backups and monitoring

### Role-Based Access
The system uses role-based selection instead of traditional authentication:
- **Admin**: Full access to all features including user management, reports, and system settings
- **Manager**: Access to inventory management, reports, suppliers, and staff oversight  
- **Cashier**: Point of sale operations, cash drawer management, and basic inventory viewing

## 📱 Usage

### Getting Started
1. Select your role from the login screen
2. Navigate to the POS tab to start making sales
3. Add products to cart by searching or browsing
4. Process payments through multiple methods
5. Generate receipts for customers

### Managing Inventory
1. Go to the Products tab (Manager/Admin only)
2. Add new products or import via CSV
3. Set stock levels and minimum thresholds
4. Monitor inventory through the Inventory tab

### Generating Reports
1. Access Reports tab for sales analytics
2. Use Stock Reports for inventory analysis
3. Export data to Excel for external analysis
4. View transaction history for detailed records

## 🔒 Security Features

- Role-based access control
- Dual authentication system (role selection + PIN authentication)
- PIN-based security with expiration and attempt tracking
- Cross-device authentication synchronization
- Data validation and sanitization
- Secure local storage encryption
- Audit trails for all transactions
- Real-time suspicious activity detection

## 📊 Business Features

### VAT Management
- Configurable VAT rates per product
- Automatic VAT calculations
- VAT-inclusive and exclusive pricing
- Detailed VAT reports

### Multi-Currency Support
- Kenyan Shilling (KSh) primary currency
- Extensible for other currencies
- Proper number formatting

### Age Verification
- Automatic prompts for restricted products
- Age recording for compliance
- Configurable age limits

### Advanced Analytics
- Real-time profit analysis
- Tax liability calculations
- Partner share management

## 🚀 Deployment

### Production Build
```bash
npm run build:prod
```

### Deployment Options
- **Netlify** (Recommended): Automatic deployments with CDN
- **Vercel**: Alternative static hosting
- **Custom Server**: Deploy to your own infrastructure

### Performance Optimization
- Code splitting for faster loading
- Image optimization
- Lazy loading of components
- Efficient state management

## 🔧 Maintenance

### Backup Management
- Real-time data synchronization
- Manual backup creation
- Export/import backup files
- Cross-device data consistency

### Data Management
- Regular data cleanup
- Transaction archiving
- Performance monitoring
- Error logging

## 📞 Support

For technical support:
- Access the Security & Audit tab for system monitoring
- Check the documentation
- Review error logs in browser console
- Contact system administrator

## 🔄 Updates

The system includes:
- Real-time data synchronization
- Version compatibility checks
- Cross-device updates
- Rollback capabilities

## 📄 License

This software is proprietary to sawahil. All rights reserved.

---

**Sawahil mobility Business System v1.0.0**  
Enterprise Business Management Solution for Professional Operations