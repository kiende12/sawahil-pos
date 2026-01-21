import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, X, Bot, User, Search, Book, HelpCircle, Minimize2, Maximize2 } from 'lucide-react';

interface Message {
  id: string;
  type: 'user' | 'bot';
  content: string;
  timestamp: Date;
  suggestions?: string[];
}

interface ChatbotGuideProps {
  currentUser?: any;
}

export default function ChatbotGuide({ currentUser }: ChatbotGuideProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      // Welcome message when chatbot opens
      const welcomeMessage: Message = {
        id: 'welcome',
        type: 'bot',
        content: `Hello ${currentUser?.firstName || 'there'}! 👋 I'm your Three Dots POS assistant. I'm here to help you navigate and use the POS system effectively. What would you like to know about?`,
        timestamp: new Date(),
        suggestions: [
          'How do I log in?',
          'How to process a sale?',
          'How to manage inventory?',
          'How to generate reports?',
          'Show me all features'
        ]
      };
      setMessages([welcomeMessage]);
    }
  }, [isOpen, currentUser]);

  const posKnowledgeBase = {
    // Login and Authentication
    login: {
      keywords: ['login', 'log in', 'sign in', 'access', 'start', 'begin', 'authentication', 'role'],
      response: `**How to Log In to Three Dots POS:**

1. **Role Selection**: When you open the system, you'll see three role options:
   - **Cashier**: For processing sales and basic operations
   - **Manager**: For inventory management, reports, and staff oversight
   - **Admin**: Full access to all features including user management

2. **Select Your Role**: Click on the appropriate role card based on your position
3. **Access Granted**: You'll be automatically logged in and taken to the Apps dashboard

**No passwords required!** The system uses role-based access for simplicity and security.

**Troubleshooting:**
- If you can't access certain features, you may need a higher role level
- Contact your administrator if you need role changes`
    },

    // Point of Sale
    pos: {
      keywords: ['pos', 'point of sale', 'sell', 'sale', 'transaction', 'checkout', 'cart', 'customer'],
      response: `**How to Process Sales (Point of Sale):**

**Step 1: Access POS**
- From the Apps dashboard, click "Point of Sale"

**Step 2: Search for Products**
- Use the search bar to find products by name, brand, SKU, or barcode
- Products display with images, prices, and stock levels

**Step 3: Add to Cart**
- Click "Add to Cart" on any product
- For age-restricted items, you'll need to verify customer age (18+)

**Step 4: Manage Cart**
- Adjust quantities using +/- buttons
- Remove items with the trash icon
- Apply discounts by clicking "Add Discount"

**Step 5: Checkout**
- Click "Proceed to Checkout"
- Choose payment method: Cash, Card, or M-Pesa
- For cash: Enter amount received (system calculates change)
- For M-Pesa: Enter customer phone number for STK push
- For split payments: Use "Split Payment" option

**Step 6: Complete Sale**
- Print or save receipt
- Stock levels update automatically

**Pro Tips:**
- Low stock items show warning indicators
- Discounts can be percentage or fixed amount
- All transactions are automatically saved and synced`
    },

    // Inventory Management
    inventory: {
      keywords: ['inventory', 'stock', 'products', 'manage products', 'add product', 'edit product', 'stock levels'],
      response: `**Inventory Management Guide:**

**Viewing Inventory:**
- Click "Inventory" from Apps dashboard
- See all products with current stock levels
- Color-coded status: Green (In Stock), Yellow (Low Stock), Red (Out of Stock)

**Managing Products (Manager/Admin only):**
- Click "Product Management" from Apps dashboard

**Adding New Products:**
1. Click "Add Product"
2. Fill in required fields:
   - Product name, brand, category, size
   - SKU (unique identifier)
   - Barcode (8-14 digits)
   - Selling price and cost price
   - Current stock and minimum stock level
   - Alcohol content (if applicable)
   - VAT percentage (0%, 8%, or 16%)
3. Upload product image (optional)
4. Mark as age-restricted if needed
5. Click "Create Product"

**Editing Products:**
- Click the edit icon next to any product
- Modify any field and save changes
- All changes are logged for security

**Stock Management:**
- Stock updates automatically with sales
- Use "Restock Orders" for purchasing
- View "Stock Reports" for detailed analysis

**Import Products:**
- Use "Import Products" for bulk uploads
- CSV format with headers: name, brand, category, size, sku, barcode, price, costprice, stock, minstock`
    },

    // Reports and Analytics
    reports: {
      keywords: ['reports', 'analytics', 'sales report', 'profit', 'dashboard', 'statistics', 'export'],
      response: `**Reports and Analytics Guide:**

**Dashboard Overview:**
- Real-time business metrics
- Today's sales, costs, and profit
- Top-selling products
- Low stock alerts

**Sales Reports:**
1. Click "Sales Reports" from Apps
2. Select date range
3. View detailed analytics:
   - Total sales and profit margins
   - Top products by revenue
   - Payment method breakdown
   - Daily performance charts
4. Export to Excel for external analysis

**Stock Reports:**
1. Click "Stock Reports" from Apps
2. Select date for daily stock summary
3. View opening/closing stock levels
4. Track stock movements and sales
5. Export detailed stock reports

**Profit Analysis (Manager/Admin):**
- Comprehensive business profitability
- Revenue vs. costs analysis
- Tax calculations and partner shares
- Key performance indicators (KPIs)
- Business expense tracking

**Transaction History:**
- View all past transactions
- Search by transaction ID or product
- Filter by payment method
- Detailed transaction breakdowns

**Export Options:**
- All reports can be exported to Excel/CSV
- Use "Data Sync" app for bulk exports
- 7-day and 30-day summary reports available`
    },

    // Cash Drawer
    cashDrawer: {
      keywords: ['cash drawer', 'cash', 'money', 'drawer', 'opening balance', 'closing balance', 'cash management'],
      response: `**Cash Drawer Management:**

**Opening the Cash Drawer:**
1. Click "Cash Drawer" from Apps
2. Click "Open Drawer"
3. Enter opening balances for:
   - Cash amount
   - M-Pesa balance
   - Card terminal balance
4. Click "Open Drawer" to start session

**During Operations:**
- All sales automatically update cash drawer
- Add manual transactions (deposits/expenses)
- View real-time balances by payment method

**Adding Manual Transactions:**
1. Click "Add Transaction"
2. Choose type: Deposit or Expense
3. Select payment method
4. Enter amount and description
5. Save transaction

**Closing the Cash Drawer:**
1. Click "Close Drawer"
2. Count actual cash and enter amounts
3. System shows expected vs. actual balances
4. Any discrepancies are highlighted
5. Confirm to close session

**Reports:**
- View session history
- Export cash drawer reports
- Track all cash movements
- Monitor discrepancies

**Best Practices:**
- Always open drawer at start of shift
- Record all cash transactions
- Close drawer at end of shift
- Investigate any discrepancies immediately`
    },

    // User Management
    users: {
      keywords: ['users', 'user management', 'add user', 'roles', 'permissions', 'staff', 'employees'],
      response: `**User Management (Admin Only):**

**Adding New Users:**
1. Click "User Management" from Apps
2. Click "Add User"
3. Fill in user details:
   - Username (unique)
   - Email address
   - First and last name
   - Role (Cashier/Manager/Admin)
4. Set active status
5. Click "Create User"

**User Roles Explained:**
- **Cashier**: POS operations, cash drawer, basic inventory viewing
- **Manager**: All cashier features + inventory management, reports, suppliers
- **Admin**: All features + user management, system settings, security

**Editing Users:**
- Click edit icon next to any user
- Modify details and save
- Deactivate users instead of deleting

**Security Features:**
- All user actions are logged
- Role-based access control
- Session management
- Activity monitoring

**Best Practices:**
- Use appropriate roles for each employee
- Regularly review user access
- Deactivate users who leave
- Monitor user activity logs`
    },

    // Suppliers and Restocking
    suppliers: {
      keywords: ['suppliers', 'restock', 'purchase orders', 'vendors', 'ordering', 'stock replenishment'],
      response: `**Supplier and Restock Management (Manager/Admin):**

**Managing Suppliers:**
1. Click "Restock Orders" from Apps
2. Go to "Suppliers" tab
3. Add new suppliers with:
   - Company name and contact person
   - Email and phone number
   - Physical address
   - Notes about products they supply

**Creating Restock Orders:**
1. Click "Create Order"
2. Select supplier
3. Add items to order:
   - Choose product from dropdown
   - Enter quantity needed
   - Set unit cost (auto-fills from product cost price)
   - System calculates total cost
4. Set expected delivery date
5. Add order notes
6. Save order

**Receiving Orders:**
1. When stock arrives, find the order
2. Click "Receive" next to the order
3. Confirm receipt
4. Stock levels update automatically
5. Order status changes to "received"

**Order Status:**
- **Pending**: Order created, not yet sent
- **Ordered**: Order sent to supplier
- **Received**: Stock received and added
- **Cancelled**: Order cancelled

**Best Practices:**
- Maintain accurate supplier contact information
- Set realistic delivery dates
- Check stock levels before ordering
- Verify received quantities match orders`
    },

    // Credit Sales
    credit: {
      keywords: ['credit', 'credit sales', 'trusted customers', 'payment plans', 'outstanding', 'debt'],
      response: `**Credit Sales Management (Manager/Admin):**

**Setting Up Trusted Customers:**
1. Click "Credit Sales" from Apps
2. Go to "Trusted Customers" tab
3. Click "Add Customer"
4. Enter customer details:
   - Full name and phone number
   - Email and address (optional)
   - Credit limit amount
   - Notes about customer

**Processing Credit Sales:**
1. Complete normal sale in POS
2. During payment, select customer for credit
3. System checks available credit limit
4. Sale is recorded as credit transaction

**Managing Credit Payments:**
1. Go to "Credit Sales" tab
2. Find customer's outstanding balance
3. Click payment icon next to sale
4. Record payment:
   - Enter amount received
   - Select payment method
   - Add notes if needed
5. Customer balance updates automatically

**Monitoring Credit:**
- View all outstanding balances
- Track overdue payments
- Monitor customer credit limits
- Export credit reports

**Credit Status:**
- **Pending**: No payments made
- **Partial**: Some payments received
- **Paid**: Fully paid
- **Overdue**: Past due date

**Best Practices:**
- Set appropriate credit limits
- Monitor payment due dates
- Follow up on overdue accounts
- Keep customer information updated`
    },

    // Refunds and Returns
    refunds: {
      keywords: ['refund', 'return', 'returns', 'refunds', 'exchange', 'money back'],
      response: `**Refunds and Returns Management (Manager/Admin):**

**Processing Returns:**
1. Click "Refunds & Returns" from Apps
2. Find the original transaction in recent transactions
3. Click "Refund" next to the transaction

**Refund Process:**
1. Select items to refund:
   - Choose quantity to refund (can be partial)
   - Enter specific reason for each item
2. Choose refund method:
   - Cash, Card, or M-Pesa
   - Usually matches original payment method
3. Select overall refund reason:
   - Defective Product
   - Wrong Item
   - Customer Changed Mind
   - Expired Product
   - Damaged in Transit
   - Other
4. Add additional notes
5. Process refund

**Stock Handling:**
- Returned items can be added back to stock
- Damaged items marked as loss
- System tracks all return reasons

**Refund Reports:**
- View all refund history
- Track refund amounts and reasons
- Export refund reports
- Monitor return patterns

**Best Practices:**
- Verify original transaction before processing
- Check item condition before accepting returns
- Document reason for all refunds
- Follow store return policy
- Keep receipts for all refunds`
    },

    // Human Resources
    hr: {
      keywords: ['hr', 'human resources', 'employees', 'staff', 'payroll', 'leave', 'performance'],
      response: `**Human Resources Management (Admin Only):**

**Employee Management:**
1. Click "Human Resources" from Apps
2. Add new employees with:
   - Personal information (name, email, phone)
   - Job details (position, department, salary)
   - Emergency contact information
   - Bank details for payroll

**Employee Documents:**
- Upload and manage employee documents
- ID copies, contracts, certificates
- Photo identification
- Other relevant documents

**Performance Reviews:**
1. Create performance reviews
2. Set review period and date
3. Rate employee (1-5 scale)
4. Document strengths and areas for improvement
5. Set goals for next period
6. Add reviewer comments

**Leave Management:**
1. Record leave requests
2. Types: Annual, Sick, Maternity, Paternity, Emergency, Unpaid
3. Set start and end dates
4. Approve or reject requests
5. Track leave balances

**HR Reports:**
- Employee statistics and summaries
- Department breakdowns
- Salary analysis
- Leave reports
- Performance tracking

**Best Practices:**
- Keep employee information updated
- Conduct regular performance reviews
- Track leave accurately
- Maintain confidential documents securely
- Follow labor law requirements`
    },

    // Security and Audit
    security: {
      keywords: ['security', 'audit', 'logs', 'suspicious', 'monitoring', 'tracking', 'safety'],
      response: `**Security and Audit System (Admin Only):**

**Audit Trail Monitoring:**
1. Click "Security & Audit" from Apps
2. View all system activities:
   - User actions and changes
   - Product modifications
   - Transaction processing
   - System access logs

**Suspicious Activity Detection:**
- System automatically detects:
  - Bulk price changes
  - Large stock adjustments
  - Excessive discounts
  - Unusual working hours
  - Frequent edits by same user

**Security Features:**
- All actions are logged with timestamps
- User identification for every change
- IP address and device tracking
- Real-time activity monitoring

**Reviewing Audit Logs:**
- Search by user, action, or entity
- Filter by severity level
- View detailed change history
- Export audit reports

**Resolving Suspicious Activities:**
1. Review flagged activities
2. Investigate with relevant staff
3. Mark as resolved with notes
4. Take corrective action if needed

**Best Practices:**
- Review audit logs regularly
- Investigate all suspicious activities
- Train staff on proper procedures
- Maintain security awareness
- Export logs for compliance`
    },

    // Backup and Data Management
    backup: {
      keywords: ['backup', 'data', 'sync', 'export', 'import', 'restore', 'cloud'],
      response: `**Data Management and Backup:**

**Automatic Backups:**
- System automatically syncs to cloud every 10 seconds
- All data is backed up in real-time
- Cross-device synchronization

**Manual Backup (Admin Only):**
1. Click "System Backup" from Apps
2. Click "Create Backup"
3. System creates local backup file
4. Export backup files for safekeeping

**Data Export:**
1. Click "Data Sync" from Apps
2. Export options:
   - Today's sales report
   - Product inventory
   - Restock orders
   - Supplier information
   - 7-day sales summary

**Restoring Data:**
1. Go to System Backup
2. Select backup to restore
3. Confirm restoration
4. System will reload with backup data

**Cloud Sync:**
- Real-time synchronization with Supabase
- Automatic conflict resolution
- Offline mode support
- Data integrity protection

**Best Practices:**
- Regular backup exports
- Monitor sync status
- Test restore procedures
- Keep backup files secure
- Verify data integrity regularly`
    },

    // Troubleshooting
    troubleshooting: {
      keywords: ['help', 'problem', 'issue', 'error', 'not working', 'fix', 'troubleshoot', 'bug'],
      response: `**Common Issues and Solutions:**

**Login Problems:**
- **Can't access features**: Check your role level (Cashier/Manager/Admin)
- **System won't load**: Refresh the page or check internet connection
- **Role selection not working**: Clear browser cache and try again

**POS Issues:**
- **Products not showing**: Check if products are added to inventory
- **Can't add to cart**: Verify product has stock available
- **Payment failing**: Check internet connection for M-Pesa, verify card details
- **Age verification**: Ensure customer is 18+ for restricted products

**Inventory Problems:**
- **Stock not updating**: Check if transaction completed successfully
- **Can't edit products**: Verify you have Manager/Admin role
- **Images not uploading**: Check file size (max 5MB) and format (JPEG/PNG/WebP)

**Sync Issues:**
- **Data not syncing**: Check internet connection and refresh manually
- **Missing transactions**: Use manual refresh in each app
- **Offline mode**: System works offline, syncs when connection restored

**Performance Issues:**
- **Slow loading**: Clear browser cache, check internet speed
- **App crashes**: Refresh page, check browser console for errors
- **Touch not working**: Ensure you're using supported browser

**Getting Help:**
- Check this chatbot for guidance
- Review error messages carefully
- Contact system administrator
- Check browser console for technical errors
- Ensure browser is up to date`
    },

    // Features Overview
    features: {
      keywords: ['features', 'apps', 'what can', 'capabilities', 'functions', 'overview', 'all features'],
      response: `**Three Dots POS System Features:**

**Core Applications:**

🏪 **Point of Sale**
- Process sales transactions
- Multiple payment methods
- Age verification for restricted products
- Receipt generation and printing

📊 **Dashboard**
- Real-time business metrics
- Sales performance overview
- Top products and alerts
- Quick system status

📦 **Inventory Management**
- View current stock levels
- Stock status indicators
- Product search and filtering

⚙️ **Product Management** (Manager/Admin)
- Add, edit, delete products
- Bulk import via CSV
- Image upload and management
- Price and stock management

👥 **User Management** (Admin)
- Add and manage system users
- Role-based access control
- User activity monitoring

🚚 **Restock Orders** (Manager/Admin)
- Supplier management
- Purchase order creation
- Stock replenishment tracking

☁️ **Data Sync** (Manager/Admin)
- Cloud synchronization
- Data export and backup
- Cross-device updates

📈 **Sales Reports** (Manager/Admin)
- Detailed sales analytics
- Performance metrics
- Export capabilities

💰 **Cash Drawer**
- Session management
- Cash flow tracking
- Balance reconciliation

📋 **Stock Reports** (Manager/Admin)
- Inventory analysis
- Stock movement tracking
- Daily stock summaries

💹 **Profit Analysis** (Manager/Admin)
- Business profitability analysis
- Tax calculations
- Expense management

🛡️ **Security & Audit** (Admin)
- Activity monitoring
- Suspicious activity detection
- Audit trail management

💳 **Credit Sales** (Manager/Admin)
- Trusted customer management
- Credit transaction tracking
- Payment collection

🔄 **Refunds & Returns** (Manager/Admin)
- Return processing
- Refund management
- Stock adjustment

👨‍💼 **Human Resources** (Admin)
- Employee management
- Performance reviews
- Leave management

💾 **System Backup** (Admin)
- Data backup and restore
- System maintenance`
    },

    // Payment Methods
    payments: {
      keywords: ['payment', 'pay', 'cash', 'card', 'mpesa', 'split payment', 'money'],
      response: `**Payment Methods Guide:**

**Cash Payments:**
1. Select "Cash" as payment method
2. Enter amount received from customer
3. System calculates change automatically
4. Complete transaction

**Card Payments:**
1. Select "Card" as payment method
2. Process payment on card terminal
3. Enter last 4 digits of card
4. Select card type (Visa/Mastercard/Amex)
5. Complete transaction

**M-Pesa Payments:**
Two options available:

**STK Push (Recommended):**
1. Select "M-Pesa" and "STK Push"
2. Enter customer's phone number
3. System sends payment request to customer's phone
4. Customer enters M-Pesa PIN
5. Payment confirmed automatically

**Direct Payment:**
1. Select "M-Pesa" and "Direct Payment"
2. Tell customer the amount
3. Customer pays using M-Pesa app or *334#
4. Verify payment received before completing

**Split Payments:**
1. Select "Split Payment" mode
2. Add multiple payment methods:
   - Enter amount for each method
   - Specify payment details
3. Ensure total equals transaction amount
4. Complete split payment

**Payment Tips:**
- Always verify payment before completing sale
- For M-Pesa, confirm transaction ID
- Keep card receipts for reconciliation
- Count cash carefully for accuracy`
    },

    // Age Verification
    age: {
      keywords: ['age', 'verification', 'restricted', 'alcohol', '18+', 'id check'],
      response: `**Age Verification Process:**

**When Age Verification Triggers:**
- Automatically appears for age-restricted products
- Products with alcohol content
- Items marked as "Age Restricted"

**Verification Steps:**
1. **Check Customer ID**: Verify government-issued photo ID
2. **Confirm Age**: Customer must be 18 years or older
3. **Enter Age** (optional): Record customer age for compliance
4. **Decision**:
   - Click "ID Verified" if customer is 18+
   - Click "Deny Sale" if under 18 or no valid ID

**Legal Requirements:**
- Must verify age for all alcohol purchases
- Valid government ID required
- No sales to anyone under 18
- Record keeping for compliance

**Acceptable ID Types:**
- National ID card
- Passport
- Driver's license
- Military ID

**What to Do:**
- **Valid ID + 18+**: Proceed with sale
- **No ID**: Politely decline sale
- **Under 18**: Refuse sale, explain policy
- **Suspicious ID**: Ask for additional verification

**Compliance Notes:**
- Age verification is legally required
- Store policy must be followed strictly
- Document any issues or concerns
- Train all staff on proper procedures`
    },

    // Discounts
    discounts: {
      keywords: ['discount', 'discounts', 'promotion', 'sale price', 'markdown', 'price reduction'],
      response: `**Applying Discounts:**

**How to Add Discounts:**
1. Add product to cart
2. Click "Add Discount" button on cart item
3. Choose discount type:
   - **Percentage**: Enter % off (e.g., 10 for 10% off)
   - **Fixed Amount**: Enter specific amount off (e.g., 50 for KSh 50 off)
4. Enter discount reason (required for audit)
5. Discount applies automatically

**Discount Types:**
- **Percentage Discount**: 5%, 10%, 15%, etc.
- **Fixed Amount**: Specific KSh amount off
- **Manager Override**: Special authorization discounts

**Discount Reasons:**
- Customer loyalty
- Bulk purchase
- Promotional offer
- Damaged packaging
- Manager approval
- Seasonal sale

**Discount Limits:**
- Maximum percentage varies by role
- Large discounts may trigger security alerts
- All discounts are logged for audit

**Removing Discounts:**
- Click "Edit Discount" on cart item
- Enter 0 or click "Remove"
- Discount is removed from item

**Best Practices:**
- Always provide valid reason
- Get manager approval for large discounts
- Be consistent with discount policies
- Monitor discount usage patterns
- Document promotional periods`
    },

    // System Navigation
    navigation: {
      keywords: ['navigate', 'navigation', 'apps', 'menu', 'dashboard', 'how to find', 'where is'],
      response: `**System Navigation Guide:**

**Main Navigation:**
1. **Apps Dashboard**: Central hub showing all available applications
2. **Header Navigation**: Quick access to apps and logout
3. **Back Buttons**: Return to Apps dashboard from any feature

**Apps Dashboard Layout:**
- **Grid View**: All apps displayed as cards
- **Role-Based**: Only shows apps you have access to
- **Color-Coded**: Different colors for different app categories

**Quick Access:**
- Click Three Dots logo to return to Apps dashboard
- Use "Apps" button in header
- Back arrows in each application

**App Categories:**
- **Sales**: POS, Transaction History
- **Inventory**: Products, Stock Reports, Restock Orders
- **Financial**: Cash Drawer, Profit Analysis, Credit Sales
- **Management**: User Management, HR, Security & Audit
- **Reports**: Sales Reports, Data Sync
- **System**: Backup, Settings

**Navigation Tips:**
- Apps dashboard is your home base
- Each app has its own back button
- Use search functions within apps
- Bookmark frequently used features
- Learn keyboard shortcuts for efficiency

**Mobile Navigation:**
- Touch-friendly interface
- Swipe gestures supported
- Responsive design for tablets
- Large touch targets for accuracy`
    },

    // System Requirements
    requirements: {
      keywords: ['requirements', 'browser', 'device', 'compatibility', 'system requirements', 'technical'],
      response: `**System Requirements and Compatibility:**

**Supported Browsers:**
- **Chrome** (Recommended): Latest version
- **Firefox**: Latest version
- **Safari**: Latest version
- **Edge**: Latest version

**Device Compatibility:**
- **Desktop**: Windows, Mac, Linux
- **Tablet**: iPad, Android tablets
- **Mobile**: iOS, Android (limited features)
- **Touch Screen**: Full touch support

**Internet Requirements:**
- **Online Mode**: Stable internet for real-time sync
- **Offline Mode**: Basic POS functions work offline
- **Sync**: Automatic when connection restored

**Hardware Recommendations:**
- **RAM**: 4GB minimum, 8GB recommended
- **Storage**: 1GB free space
- **Screen**: 1024x768 minimum resolution
- **Touch**: Multi-touch support for tablets

**Network Requirements:**
- **Bandwidth**: 1 Mbps minimum
- **Latency**: Low latency for real-time features
- **Firewall**: Allow Supabase connections
- **HTTPS**: Secure connection required

**Performance Tips:**
- Close unnecessary browser tabs
- Clear cache regularly
- Use latest browser version
- Ensure stable internet connection
- Restart browser if experiencing issues

**Troubleshooting:**
- **Slow performance**: Check internet speed, clear cache
- **Features not loading**: Verify browser compatibility
- **Touch issues**: Ensure touch screen is calibrated
- **Sync problems**: Check firewall and network settings`
    }
  };

  const findBestResponse = (userInput: string): string => {
    const input = userInput.toLowerCase();
    
    // Check for exact matches first
    for (const [key, knowledge] of Object.entries(posKnowledgeBase)) {
      if (knowledge.keywords.some(keyword => input.includes(keyword))) {
        return knowledge.response;
      }
    }

    // If no match found, provide general help
    return `I'd be happy to help you with the Three Dots POS system! Here are some topics I can assist with:

**🏪 Sales Operations:**
- How to process sales and transactions
- Payment methods (Cash, Card, M-Pesa)
- Age verification for restricted products
- Applying discounts and promotions

**📦 Inventory Management:**
- Adding and editing products
- Stock level monitoring
- Restock orders and suppliers
- Stock reports and analytics

**💰 Financial Features:**
- Cash drawer management
- Credit sales and trusted customers
- Refunds and returns processing
- Profit analysis and reporting

**👥 User Management:**
- Adding and managing users
- Role-based permissions
- Employee management (HR)

**🛡️ Security & Monitoring:**
- Audit trail review
- Suspicious activity detection
- System security features

**📊 Reports and Analytics:**
- Sales reports and analytics
- Stock reports
- Export capabilities

**⚙️ System Features:**
- Data backup and restore
- Cloud synchronization
- Troubleshooting guide

Try asking me something like:
- "How do I process a sale?"
- "How to add new products?"
- "How does cash drawer work?"
- "Show me all features"

What specific topic would you like help with?`;
  };

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    const userMessage: Message = {
      id: `user_${Date.now()}`,
      type: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Simulate bot thinking time
    setTimeout(() => {
      const botResponse = findBestResponse(userMessage.content);
      const botMessage: Message = {
        id: `bot_${Date.now()}`,
        type: 'bot',
        content: botResponse,
        timestamp: new Date(),
        suggestions: [
          'How to process a sale?',
          'How to manage inventory?',
          'How to generate reports?',
          'What are all the features?',
          'How to troubleshoot issues?'
        ]
      };

      setMessages(prev => [...prev, botMessage]);
      setIsTyping(false);
    }, 1000 + Math.random() * 1000); // Random delay for realism
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInputValue(suggestion);
    handleSendMessage();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setMessages([]); // Clear messages when closing
    setInputValue('');
    setIsTyping(false);
  };

  const handleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 rounded-full shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 z-40"
        title="POS System Guide"
      >
        <MessageCircle className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div className={`fixed bottom-6 right-6 bg-white rounded-lg shadow-2xl border border-gray-200 z-50 transition-all duration-300 ${
      isMinimized ? 'w-80 h-16' : 'w-96 h-[600px]'
    }`}>
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 rounded-t-lg flex items-center justify-between">
        <div className="flex items-center">
          <Bot className="w-5 h-5 mr-2" />
          <h3 className="font-semibold">POS Assistant</h3>
          <span className="ml-2 text-xs bg-white/20 px-2 py-1 rounded-full">Online</span>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={handleMinimize}
            className="text-white/80 hover:text-white transition-colors"
            title={isMinimized ? "Expand" : "Minimize"}
          >
            {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={handleClose}
            className="text-white/80 hover:text-white transition-colors"
            title="Close Assistant"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Messages */}
          <div className="h-96 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-3 rounded-lg ${
                  message.type === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  <div className="flex items-start">
                    {message.type === 'bot' && (
                      <Bot className="w-4 h-4 mr-2 mt-0.5 text-blue-600" />
                    )}
                    <div className="flex-1">
                      <div className="text-sm whitespace-pre-wrap">{message.content}</div>
                      <div className="text-xs opacity-70 mt-1">
                        {message.timestamp.toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                  
                  {/* Suggestions */}
                  {message.type === 'bot' && message.suggestions && (
                    <div className="mt-3 space-y-1">
                      <div className="text-xs opacity-70 mb-2">Quick questions:</div>
                      {message.suggestions.map((suggestion, index) => (
                        <button
                          key={index}
                          onClick={() => handleSuggestionClick(suggestion)}
                          className="block w-full text-left text-xs bg-white/20 hover:bg-white/30 px-2 py-1 rounded transition-colors"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-gray-100 text-gray-800 p-3 rounded-lg">
                  <div className="flex items-center">
                    <Bot className="w-4 h-4 mr-2 text-blue-600" />
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-gray-200 p-4">
            <div className="flex space-x-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask me anything about the business system..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                disabled={isTyping}
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isTyping}
                className="bg-blue-600 text-white p-2 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex items-center justify-between mt-2">
              <div className="text-xs text-gray-500">
                Press Enter to send • Shift+Enter for new line
              </div>
              <div className="flex space-x-1">
                <button
                  onClick={() => handleSuggestionClick('How do I log in?')}
                  className="text-xs text-blue-600 hover:text-blue-800 px-2 py-1 rounded hover:bg-blue-50"
                >
                  Login
                </button>
                <button
                  onClick={() => handleSuggestionClick('How to process a sale?')}
                  className="text-xs text-blue-600 hover:text-blue-800 px-2 py-1 rounded hover:bg-blue-50"
                >
                  Sales
                </button>
                <button
                  onClick={() => handleSuggestionClick('Show me all features')}
                  className="text-xs text-blue-600 hover:text-blue-800 px-2 py-1 rounded hover:bg-blue-50"
                >
                  Features
                </button>
                <button
                  onClick={handleClose}
                  className="text-xs text-red-600 hover:text-red-800 px-2 py-1 rounded hover:bg-red-50"
                  title="Close Assistant"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}