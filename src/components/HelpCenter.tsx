import React, { useState } from 'react';
import { Book, Search, ChevronRight, ChevronDown, ArrowLeft, HelpCircle, Video, FileText, MessageCircle } from 'lucide-react';

interface HelpCenterProps {
  currentUser?: any;
  onNavigateBack?: () => void;
}

interface HelpSection {
  id: string;
  title: string;
  icon: React.ComponentType<any>;
  description: string;
  articles: HelpArticle[];
}

interface HelpArticle {
  id: string;
  title: string;
  content: string;
  tags: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export default function HelpCenter({ currentUser, onNavigateBack }: HelpCenterProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<HelpArticle | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  const helpSections: HelpSection[] = [
    {
      id: 'getting-started',
      title: 'Getting Started',
      icon: HelpCircle,
      description: 'Basic setup and first steps',
      articles: [
        {
          id: 'login-guide',
          title: 'How to Log In',
          difficulty: 'beginner',
          tags: ['login', 'authentication', 'roles'],
          content: `# How to Log In to Sawahil POS

## Role-Based Access System
Sawahil POS uses a simple role-based login system. No passwords required!

### Available Roles:
1. **Cashier** - Basic POS operations
2. **Manager** - Inventory and reports access
3. **Admin** - Full system access

### Login Steps:
1. Open the Sawahil POS system
2. You'll see three role cards on the login screen
3. Click on your assigned role
4. You'll be automatically logged in

### Role Permissions:
- **Cashier**: POS, Cash Drawer, Transaction History, Profile
- **Manager**: All Cashier features + Inventory, Products, Reports, Suppliers
- **Admin**: All features + User Management, Security, HR, System Backup

### Troubleshooting:
- If you can't see certain apps, check your role level
- Contact your administrator for role changes
- Refresh the page if login doesn't work`
        },
        {
          id: 'dashboard-overview',
          title: 'Understanding the Dashboard',
          difficulty: 'beginner',
          tags: ['dashboard', 'overview', 'metrics'],
          content: `# Dashboard Overview

## Main Dashboard Features
The dashboard provides a real-time overview of your business performance.

### Key Metrics Cards:
- **Today's Sales**: Total revenue for current day
- **Today's Costs**: Total cost of goods sold
- **Today's Profit**: Gross profit and margin percentage
- **Transactions**: Number of completed sales
- **Discounts**: Total discounts given

### Top Products Section:
- Shows best-selling items by revenue
- Displays quantity sold and profit per item
- Updates in real-time with each sale

### Low Stock Alerts:
- Products at or below minimum stock levels
- Helps prevent stockouts
- Links to restock management

### Recent Performance:
- 7-day summary of sales and profit
- Cross-device synchronization status
- System health indicators

### Using the Dashboard:
1. Check metrics at start of day
2. Monitor low stock alerts
3. Review top products for trends
4. Use data for business decisions`
        }
      ]
    },
    {
      id: 'sales-operations',
      title: 'Sales Operations',
      icon: MessageCircle,
      description: 'Processing sales and transactions',
      articles: [
        {
          id: 'process-sale',
          title: 'How to Process a Sale',
          difficulty: 'beginner',
          tags: ['sales', 'pos', 'transaction', 'checkout'],
          content: `# How to Process a Sale

## Complete Sales Process Guide

### Step 1: Access Point of Sale
- From Apps dashboard, click "Point of Sale"
- You'll see product search on left, shopping cart on right

### Step 2: Find Products
**Search Methods:**
- Type product name, brand, or SKU in search bar
- Scan barcode (if barcode scanner connected)
- Browse product grid

**Product Information:**
- Each product shows image, name, brand, size
- Current stock level displayed
- Price clearly shown
- Low stock warnings visible

### Step 3: Add Items to Cart
- Click "Add to Cart" on desired products
- For age-restricted items, age verification popup appears
- Verify customer ID and confirm they're 18+
- Items appear in shopping cart with quantities

### Step 4: Manage Cart
**Adjust Quantities:**
- Use +/- buttons to change quantities
- Maximum quantity limited by available stock
- Remove items with trash icon

**Apply Discounts:**
- Click "Add Discount" on cart items
- Choose percentage or fixed amount
- Enter reason for audit trail
- Discount applies immediately

### Step 5: Checkout Process
- Review cart total (subtotal + VAT)
- Click "Proceed to Checkout"
- Payment modal opens

### Step 6: Payment Processing
**Cash Payment:**
- Enter amount received from customer
- System calculates change automatically
- Complete transaction

**Card Payment:**
- Process on card terminal
- Enter last 4 digits and card type
- Complete transaction

**M-Pesa Payment:**
- Choose STK Push or Direct Payment
- For STK: Enter customer phone, system sends prompt
- For Direct: Customer pays manually
- Verify payment received

**Split Payment:**
- Use for multiple payment methods
- Add each payment method and amount
- Ensure total equals transaction amount

### Step 7: Complete Sale
- Receipt automatically generated
- Print or save receipt
- Stock levels update automatically
- Transaction recorded in system

### Important Notes:
- Always verify age for restricted products
- Check payment before completing sale
- Keep receipts for customer service
- Monitor stock levels during sales`
        },
        {
          id: 'payment-methods',
          title: 'Payment Methods Guide',
          difficulty: 'beginner',
          tags: ['payment', 'cash', 'card', 'mpesa'],
          content: `# Payment Methods Guide

## Supported Payment Methods

### 1. Cash Payments
**Process:**
1. Customer provides cash
2. Enter amount received
3. System calculates change
4. Give change to customer
5. Complete transaction

**Best Practices:**
- Count cash carefully
- Verify bills are genuine
- Give correct change
- Keep cash drawer organized

### 2. Card Payments
**Process:**
1. Process payment on card terminal
2. Enter last 4 digits of card
3. Select card type (Visa/Mastercard/Amex)
4. Complete transaction

**Tips:**
- Ensure card terminal is working
- Keep card receipts
- Verify card details
- Handle declined cards professionally

### 3. M-Pesa Payments
**STK Push (Recommended):**
1. Enter customer's phone number
2. System sends payment request
3. Customer enters M-Pesa PIN on phone
4. Payment confirmed automatically

**Direct Payment:**
1. Tell customer the amount
2. Customer pays using M-Pesa app
3. Verify payment received
4. Complete transaction

**M-Pesa Tips:**
- Verify phone number format
- Wait for payment confirmation
- Keep transaction IDs for reference
- Handle failed payments gracefully

### 4. Split Payments
**When to Use:**
- Customer wants to pay with multiple methods
- Partial cash, partial card payments
- Group payments

**Process:**
1. Select "Split Payment" mode
2. Add first payment method and amount
3. Add additional payment methods
4. Ensure total equals transaction amount
5. Complete split payment

### Payment Troubleshooting:
- **M-Pesa fails**: Check phone number, try again
- **Card declined**: Try different card or payment method
- **Cash shortage**: Request exact amount or provide change
- **System error**: Restart payment process`
        }
      ]
    },
    {
      id: 'inventory-management',
      title: 'Inventory Management',
      icon: FileText,
      description: 'Managing products and stock',
      articles: [
        {
          id: 'add-products',
          title: 'Adding New Products',
          difficulty: 'intermediate',
          tags: ['products', 'inventory', 'stock'],
          content: `# Adding New Products

## Product Management Access
**Required Role:** Manager or Admin
**Location:** Apps → Product Management

## Adding Individual Products

### Step 1: Access Product Management
- Click "Product Management" from Apps dashboard
- Click "Add Product" button

### Step 2: Basic Information
**Required Fields:**
- **Product Name**: Full product name
- **Brand**: Manufacturer or brand name
- **Category**: Select from dropdown (Whiskey, Vodka, Beer, etc.)
- **Size**: Package size (750ml, 1L, 6 Pack, etc.)

### Step 3: Identification
**SKU (Stock Keeping Unit):**
- Unique identifier for your inventory
- Use format like "JW001" for Johnnie Walker
- Must be uppercase letters and numbers only

**Barcode:**
- 8-14 digit product barcode
- Scan from product packaging
- Must be unique in system

### Step 4: Pricing
**Selling Price:**
- Customer-facing price in KSh
- Include any markup for profit

**Cost Price:**
- What you pay supplier for product
- Used for profit calculations
- Keep confidential

### Step 5: Stock Information
**Current Stock:**
- How many units you currently have
- Updates automatically with sales

**Minimum Stock:**
- Reorder level threshold
- System alerts when stock reaches this level

### Step 6: Product Details
**Alcohol Content:**
- Percentage for alcoholic beverages
- Used for age verification

**VAT Percentage:**
- 0% (VAT Exempt)
- 8% (Reduced Rate)
- 16% (Standard Rate)

**Age Restricted:**
- Check box for alcoholic products
- Triggers age verification during sales

### Step 7: Product Image
**Upload Image:**
- Click "Upload Image"
- Select JPEG, PNG, or WebP file
- Maximum 5MB file size
- Image appears in POS and reports

### Step 8: Save Product
- Review all information
- Click "Create Product"
- Product appears in inventory immediately

## Bulk Import Products

### CSV Import Process:
1. Click "Import Products" button
2. Select CSV file with proper headers
3. System validates and imports products

### CSV Format Required:
\`\`\`
name,brand,category,size,sku,barcode,price,costprice,stock,minstock,alcoholcontent,isrestricted,vatpercentage
Johnnie Walker Black,Johnnie Walker,Whiskey,750ml,JW001,5000267014135,2850,2200,12,5,40,true,16
\`\`\`

### Import Tips:
- Use exact header names
- Ensure SKUs and barcodes are unique
- Validate data before import
- Test with small batch first`
        },
        {
          id: 'stock-management',
          title: 'Stock Level Management',
          difficulty: 'intermediate',
          tags: ['stock', 'inventory', 'levels'],
          content: `# Stock Level Management

## Understanding Stock Levels

### Stock Status Indicators:
- **Green**: In Stock (above minimum level)
- **Yellow**: Low Stock (at or below minimum)
- **Red**: Out of Stock (zero units)

### Automatic Stock Updates:
- Sales reduce stock automatically
- Restock orders increase stock when received
- Manual adjustments tracked in audit logs

## Monitoring Stock Levels

### Inventory View:
1. Click "Inventory" from Apps
2. See all products with current stock
3. Sort by stock level or status
4. Identify products needing restock

### Low Stock Alerts:
- Dashboard shows low stock products
- Email notifications (if configured)
- Reorder recommendations

### Stock Reports:
1. Click "Stock Reports" from Apps
2. Select date for daily summary
3. View opening/closing stock
4. Track stock movements
5. Export detailed reports

## Manual Stock Adjustments

### When to Adjust:
- Physical count differs from system
- Damaged or expired products
- Theft or loss
- Supplier returns

### Adjustment Process:
1. Go to Product Management
2. Edit the product
3. Update stock quantity
4. System logs the change
5. Provide reason in notes

### Best Practices:
- Conduct regular stock counts
- Investigate discrepancies immediately
- Document all adjustments
- Train staff on proper procedures
- Use restock orders for replenishment

## Restock Management

### Setting Minimum Levels:
- Based on sales velocity
- Consider supplier lead times
- Account for seasonal variations
- Review and adjust regularly

### Reorder Points:
- System alerts at minimum level
- Create restock orders promptly
- Monitor supplier performance
- Plan for peak periods`
        }
      ]
    },
    {
      id: 'advanced-features',
      title: 'Advanced Features',
      icon: Video,
      description: 'Advanced system capabilities',
      articles: [
        {
          id: 'profit-analysis',
          title: 'Profit Analysis and Business Intelligence',
          difficulty: 'advanced',
          tags: ['profit', 'analysis', 'business', 'kpi'],
          content: `# Profit Analysis and Business Intelligence

## Accessing Profit Analysis
**Required Role:** Manager or Admin
**Location:** Apps → Profit Analysis

## Understanding Profit Metrics

### Revenue Analysis:
- **Total Sales**: Gross revenue from all transactions
- **Total Cost**: Cost of goods sold
- **Gross Profit**: Sales minus costs
- **Gross Profit Margin**: Percentage of profit vs. sales

### Expense Management:
**Adding Business Expenses:**
1. Go to "Business Expenses" tab
2. Click "Add Expense"
3. Enter expense details:
   - Name and amount
   - Frequency (daily/weekly/monthly/yearly)
   - Category (rent/utilities/licenses/salaries/other)
4. System calculates monthly impact

### Tax Calculations:
**VAT Management:**
- Automatic VAT calculations per product
- Configurable VAT rates (0%, 8%, 16%)
- VAT collection and payable amounts

**Turnover Tax:**
- Automatic calculation based on revenue
- Configurable threshold and rate
- Monthly tax liability estimates

### Partner Share Analysis:
- Configure partner percentage
- Automatic profit sharing calculations
- Final profit after partner share

### Key Performance Indicators (KPIs):
- **Average Transaction Value**: Revenue ÷ transaction count
- **Stock Turnover Ratio**: How efficiently inventory moves
- **Return on Investment**: Profit percentage on investment
- **Expense Ratio**: Expenses as percentage of revenue
- **Tax Burden**: Tax liability as percentage of revenue

## Using Profit Analysis:

### Daily Monitoring:
1. Check gross profit margins
2. Monitor expense ratios
3. Track KPI trends
4. Identify improvement areas

### Monthly Review:
1. Analyze full month data
2. Calculate tax liabilities
3. Review partner shares
4. Plan for next month

### Export and Reporting:
- Export detailed profit reports
- Share with stakeholders
- Use for business planning
- Track performance over time`
        },
        {
          id: 'security-audit',
          title: 'Security and Audit System',
          difficulty: 'advanced',
          tags: ['security', 'audit', 'monitoring'],
          content: `# Security and Audit System

## Accessing Security Features
**Required Role:** Admin only
**Location:** Apps → Security & Audit

## Audit Trail Monitoring

### What Gets Logged:
- All user actions and changes
- Product modifications
- Price changes
- Stock adjustments
- User management activities
- System access and logout

### Audit Log Information:
- **Timestamp**: Exact time of action
- **User**: Who performed the action
- **Action Type**: Create, Update, or Delete
- **Entity**: What was changed (Product, User, etc.)
- **Changes**: Detailed before/after values
- **Severity**: Low, Medium, High, or Critical

### Reviewing Audit Logs:
1. Use search to find specific activities
2. Filter by severity, user, or date range
3. Click "View" for detailed change information
4. Export audit reports for compliance

## Suspicious Activity Detection

### Automatic Detection:
- **Bulk Price Changes**: Multiple price changes in short time
- **Stock Manipulation**: Large stock adjustments
- **Large Discounts**: Excessive discount amounts
- **Frequent Edits**: Too many changes by one user
- **Unusual Hours**: Activity outside business hours

### Activity Severity Levels:
- **Medium**: Requires attention
- **High**: Immediate review needed
- **Critical**: Urgent investigation required

### Resolving Suspicious Activities:
1. Review the flagged activity
2. Investigate with relevant staff member
3. Document findings
4. Mark as resolved with notes
5. Take corrective action if needed

## Security Best Practices:

### Daily Monitoring:
- Review new audit entries
- Check for suspicious activities
- Monitor user access patterns
- Verify system integrity

### Weekly Reviews:
- Export audit reports
- Analyze activity patterns
- Train staff on security procedures
- Update security policies

### Monthly Audits:
- Comprehensive security review
- User access audit
- System performance analysis
- Compliance reporting

## Data Protection:
- All data encrypted in transit
- Secure cloud storage
- Regular automated backups
- Role-based access control
- Activity logging and monitoring`
        }
      ]
    },
    {
      id: 'troubleshooting',
      title: 'Troubleshooting',
      icon: HelpCircle,
      description: 'Common issues and solutions',
      articles: [
        {
          id: 'common-issues',
          title: 'Common Issues and Solutions',
          difficulty: 'beginner',
          tags: ['troubleshooting', 'problems', 'fixes'],
          content: `# Common Issues and Solutions

## Login and Access Issues

### Problem: Can't access certain features
**Solution:**
- Check your role level (Cashier/Manager/Admin)
- Contact administrator for role upgrade
- Refresh page and try again

### Problem: System won't load
**Solution:**
- Check internet connection
- Refresh browser page
- Clear browser cache
- Try different browser

## POS and Sales Issues

### Problem: Products not showing in search
**Solution:**
- Verify products are added to inventory
- Check spelling in search
- Ensure products have stock > 0
- Refresh product data

### Problem: Can't add product to cart
**Solution:**
- Check if product has available stock
- Verify product is not discontinued
- Refresh page and try again

### Problem: Payment processing fails
**Solution:**
- **M-Pesa**: Verify phone number format
- **Card**: Check card terminal connection
- **Cash**: Ensure amount entered correctly
- Check internet connection

### Problem: Age verification not working
**Solution:**
- Ensure customer has valid ID
- Customer must be 18 or older
- Check product is marked as restricted
- Contact manager if policy questions

## Inventory and Stock Issues

### Problem: Stock levels incorrect
**Solution:**
- Check recent transactions
- Verify restock orders received
- Perform physical count
- Make manual adjustment with reason

### Problem: Can't edit products
**Solution:**
- Verify Manager/Admin role
- Check if product is in use
- Refresh page and try again
- Contact administrator

### Problem: Images not uploading
**Solution:**
- Check file size (max 5MB)
- Use supported formats (JPEG/PNG/WebP)
- Check internet connection
- Try smaller image file

## Sync and Data Issues

### Problem: Data not syncing between devices
**Solution:**
- Check internet connection on all devices
- Use manual refresh in each app
- Wait for automatic sync (every 10 seconds)
- Contact administrator if persistent

### Problem: Missing transactions
**Solution:**
- Check date range in reports
- Verify transaction completed successfully
- Use manual refresh
- Check audit logs for transaction

### Problem: System running slowly
**Solution:**
- Close unnecessary browser tabs
- Clear browser cache
- Check internet speed
- Restart browser

## Hardware Issues

### Problem: Touch screen not responsive
**Solution:**
- Clean screen surface
- Calibrate touch screen
- Check for screen protector interference
- Use mouse as backup

### Problem: Barcode scanner not working
**Solution:**
- Check USB connection
- Test scanner with other applications
- Manual entry as backup
- Contact technical support

## Getting Additional Help

### Immediate Help:
- Use this chatbot for quick answers
- Check error messages for clues
- Try basic troubleshooting steps

### Technical Support:
- Contact system administrator
- Provide error details and screenshots
- Note what you were doing when issue occurred
- Check browser console for error messages

### Emergency Procedures:
- Use offline mode if internet fails
- Manual cash register as backup
- Document all transactions for later entry
- Contact management immediately`
        }
      ]
    }
  ];

  const toggleSection = (sectionId: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionId)) {
      newExpanded.delete(sectionId);
    } else {
      newExpanded.add(sectionId);
    }
    setExpandedSections(newExpanded);
  };

  const searchArticles = () => {
    if (!searchTerm.trim()) return [];
    
    const results: (HelpArticle & { sectionTitle: string })[] = [];
    
    helpSections.forEach(section => {
      section.articles.forEach(article => {
        const searchLower = searchTerm.toLowerCase();
        const matchesTitle = article.title.toLowerCase().includes(searchLower);
        const matchesContent = article.content.toLowerCase().includes(searchLower);
        const matchesTags = article.tags.some(tag => tag.toLowerCase().includes(searchLower));
        
        if (matchesTitle || matchesContent || matchesTags) {
          results.push({ ...article, sectionTitle: section.title });
        }
      });
    });
    
    return results;
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-100 text-green-800';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const searchResults = searchTerm.trim() ? searchArticles() : [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              {onNavigateBack && (
                <button
                  onClick={onNavigateBack}
                  className="mr-4 p-2 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              )}
              <Book className="w-8 h-8 mr-3" />
              <div>
                <h1 className="text-3xl font-bold">Help Center</h1>
                <p className="text-blue-100">Complete guide to Sawahil POS System</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-blue-100">
                Welcome, {currentUser?.firstName || 'User'}
              </div>
              <div className="text-xs text-blue-200">
                Role: {currentUser?.role || 'Unknown'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        {/* Search */}
        <div className="mb-8">
          <div className="relative max-w-2xl mx-auto">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search help articles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
            />
          </div>
        </div>

        {/* Search Results */}
        {searchTerm.trim() && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              Search Results ({searchResults.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {searchResults.map((article) => (
                <div
                  key={article.id}
                  onClick={() => setSelectedArticle(article)}
                  className="bg-white rounded-lg shadow-md p-4 hover:shadow-lg transition-shadow cursor-pointer border border-gray-200"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-gray-800 text-sm">{article.title}</h3>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getDifficultyColor(article.difficulty)}`}>
                      {article.difficulty}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mb-2">From: {article.sectionTitle}</p>
                  <div className="flex flex-wrap gap-1">
                    {article.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Help Sections */}
        {!searchTerm.trim() && !selectedArticle && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {helpSections.map((section) => {
              const Icon = section.icon;
              const isExpanded = expandedSections.has(section.id);
              
              return (
                <div key={section.id} className="bg-white rounded-lg shadow-md border border-gray-200">
                  <button
                    onClick={() => toggleSection(section.id)}
                    className="w-full p-6 text-left hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <Icon className="w-6 h-6 text-blue-600 mr-3" />
                        <div>
                          <h3 className="text-lg font-semibold text-gray-800">{section.title}</h3>
                          <p className="text-sm text-gray-600">{section.description}</p>
                          <p className="text-xs text-blue-600 mt-1">{section.articles.length} articles</p>
                        </div>
                      </div>
                      {isExpanded ? (
                        <ChevronDown className="w-5 h-5 text-gray-400" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                  </button>
                  
                  {isExpanded && (
                    <div className="px-6 pb-6">
                      <div className="space-y-2">
                        {section.articles.map((article) => (
                          <button
                            key={article.id}
                            onClick={() => setSelectedArticle(article)}
                            className="w-full text-left p-3 rounded-lg hover:bg-blue-50 transition-colors border border-gray-100"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="font-medium text-gray-800 text-sm">{article.title}</h4>
                                <div className="flex items-center space-x-2 mt-1">
                                  <span className={`px-2 py-1 text-xs font-medium rounded-full ${getDifficultyColor(article.difficulty)}`}>
                                    {article.difficulty}
                                  </span>
                                  <div className="flex space-x-1">
                                    {article.tags.slice(0, 2).map((tag) => (
                                      <span key={tag} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>
                              <ChevronRight className="w-4 h-4 text-gray-400" />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Article View */}
        {selectedArticle && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => setSelectedArticle(null)}
                className="flex items-center text-blue-600 hover:text-blue-800 transition-colors"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Help Center
              </button>
              <div className="flex items-center space-x-2">
                <span className={`px-3 py-1 text-sm font-medium rounded-full ${getDifficultyColor(selectedArticle.difficulty)}`}>
                  {selectedArticle.difficulty}
                </span>
              </div>
            </div>
            
            <div className="prose max-w-none">
              <div className="mb-4">
                <div className="flex flex-wrap gap-2 mb-4">
                  {selectedArticle.tags.map((tag) => (
                    <span key={tag} className="px-3 py-1 bg-blue-100 text-blue-700 text-sm rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              
              <div className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                {selectedArticle.content}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}