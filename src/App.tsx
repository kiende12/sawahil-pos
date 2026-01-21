import React, { useState, useEffect } from 'react';
import { User, Crown, Users, User as UserIcon, Package } from 'lucide-react';
import AppGrid from './components/AppGrid';
import Dashboard from './components/Dashboard';
import ProductSearch from './components/ProductSearch';
import ProductGrid from './components/ProductGrid';
import ShoppingCart from './components/ShoppingCart';
import ProductManagement from './components/ProductManagement';
import UserManagement from './components/UserManagement';
import RestockManagement from './components/RestockManagement';
import CloudSyncStatus from './components/CloudSyncStatus';
import SalesReports from './components/SalesReports';
import TransactionHistory from './components/TransactionHistory';
import StockReport from './components/StockReport';
import CashDrawer from './components/CashDrawer';
import ProfitAnalysis from './components/ProfitAnalysis';
import AuditTrail from './components/AuditTrail';
import CreditSalesManagement from './components/CreditSalesManagement';
import RefundManagement from './components/RefundManagement';
import HumanResources from './components/HumanResources';
import BackupManager from './components/BackupManager';
import UserProfile from './components/UserProfile';
import HelpCenter from './components/HelpCenter';
import ChatbotGuide from './components/ChatbotGuide';
import ShopSettings from './components/ShopSettings';
import Receipt from './components/Receipt';
import PaymentModal from './components/PaymentModal';
import AgeVerificationModal from './components/AgeVerificationModal';
import PinAuthModal from './components/PinAuthModal';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';
import { supabase } from './lib/supabase';
import { Product, CartItem, Transaction, User as UserType, UserRole, PaymentDetails } from './types';
import { mockProducts, mockUsers, mockSuppliers, mockRestockOrders } from './data/mockData';
import { formatCurrency, generateTransactionId, calculateSubtotal, calculateTax, calculateTotal, calculateTotalCost, calculateGrossProfit, calculateDiscountedSubtotal, calculateTotalDiscount } from './utils/calculations';
import { StockTrackingService } from './utils/stockTracking';
import { CashDrawerService } from './utils/cashDrawer';
import { SupabaseService } from './services/supabaseService';
import { useLocalStorage } from './hooks/useLocalStorage';

function App() {
  // Authentication state
  const [currentUser, setCurrentUser] = useLocalStorage<UserType | null>('currentUser', null, (value) => {
    if (value && value.createdAt) {
      return { ...value, createdAt: new Date(value.createdAt), lastLogin: value.lastLogin ? new Date(value.lastLogin) : undefined };
    }
    return value;
  });
  const [showPinAuth, setShowPinAuth] = useState(false);
  const [authMethod, setAuthMethod] = useState<'role_selection' | 'pin_code'>('role_selection');
  const [shopSettings, setShopSettings] = useState({
    id: '',
    shopName: 'Three Dots POS',
    shopDescription: 'Professional Point of Sale System',
    address: '',
    phone: '',
    email: '',
    logo: '',
    createdAt: new Date(),
    updatedAt: new Date()
  });
  
  // Application state
  const [currentApp, setCurrentApp] = useState<string>('apps');
  const [isLoading, setIsLoading] = useState(true);
  
  // Data state with Supabase integration
  const [products, setProducts] = useLocalStorage<Product[]>('products', mockProducts, (value) => 
    value.map((p: any) => ({ ...p, createdAt: p.createdAt ? new Date(p.createdAt) : new Date() }))
  );
  
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>('transactions', [], (value) =>
    value.map((t: any) => ({ ...t, timestamp: new Date(t.timestamp) }))
  );
  
  const [users, setUsers] = useLocalStorage<UserType[]>('users', mockUsers, (value) =>
    value.map((u: any) => ({ 
      ...u, 
      createdAt: new Date(u.createdAt), 
      lastLogin: u.lastLogin ? new Date(u.lastLogin) : undefined 
    }))
  );
  
  const [suppliers, setSuppliers] = useLocalStorage('suppliers', mockSuppliers, (value) =>
    value.map((s: any) => ({ ...s, createdAt: new Date(s.createdAt) }))
  );
  
  const [restockOrders, setRestockOrders] = useLocalStorage('restockOrders', mockRestockOrders, (value) =>
    value.map((r: any) => ({ 
      ...r, 
      orderDate: new Date(r.orderDate),
      expectedDate: r.expectedDate ? new Date(r.expectedDate) : undefined,
      receivedDate: r.receivedDate ? new Date(r.receivedDate) : undefined
    }))
  );

  // POS state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showAgeVerification, setShowAgeVerification] = useState(false);
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<Transaction | null>(null);

  // Services
  const [stockService] = useState(() => StockTrackingService.getInstance());
  const [cashDrawerService] = useState(() => CashDrawerService.getInstance());

  // Initialize data on app start
  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Load shop settings first
        try {
          const settings = await SupabaseService.getShopSettings();
          setShopSettings(settings);
          // Also save to localStorage for offline access
          localStorage.setItem('shopSettings', JSON.stringify(settings));
        } catch (error) {
          console.error('Failed to load shop settings:', error);
          // Fallback to localStorage if Supabase fails
          const localSettings = localStorage.getItem('shopSettings');
          if (localSettings) {
            try {
              const parsed = JSON.parse(localSettings);
              setShopSettings({
                ...parsed,
                createdAt: new Date(parsed.createdAt),
                updatedAt: new Date(parsed.updatedAt)
              });
            } catch (parseError) {
              console.error('Failed to parse local shop settings:', parseError);
            }
          }
        }

        // Load users first to check authentication method
        const [supabaseUsers, pinUsers] = await Promise.all([
          SupabaseService.getUsers().catch(() => []),
          SupabaseService.getUsersWithPinAuth().catch(() => [])
        ]);
        
        if (supabaseUsers.length > 0) {
          setUsers(supabaseUsers);
          // Check if we should use PIN authentication - if ANY user has PIN enabled
          setAuthMethod(pinUsers.length > 0 ? 'pin_code' : 'role_selection');
        }

        // Try to load data from Supabase
        const [supabaseProducts, supabaseTransactions] = await Promise.all([
          SupabaseService.getProducts().catch(() => []),
          SupabaseService.getTransactions().catch(() => [])
        ]);

        // Use Supabase data if available, otherwise keep local data
        if (supabaseProducts.length > 0) {
          setProducts(supabaseProducts);
        }
        if (supabaseTransactions.length > 0) {
          setTransactions(supabaseTransactions);
        }

        // Initialize stock tracking
        stockService.initializeDailyStock(products);
      } catch (error) {
        console.error('Failed to initialize app data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);

  // Set up real-time subscription for shop settings
  useEffect(() => {
    const setupRealtimeSync = () => {
      const channel = supabase
        .channel('shop_settings_changes')
        .on('postgres_changes', 
          { 
            event: '*', 
            schema: 'public', 
            table: 'shop_settings' 
          }, 
          (payload) => {
            console.log('Shop settings updated from another device:', payload);
            // Reload shop settings when changed from another device
            SupabaseService.getShopSettings().then(settings => {
              setShopSettings(settings);
              localStorage.setItem('shopSettings', JSON.stringify(settings));
              // Force a re-render to update all components
              window.dispatchEvent(new Event('shopSettingsUpdated'));
            }).catch(error => {
              console.error('Failed to sync shop settings:', error);
            });
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    const cleanup = setupRealtimeSync();
    
    // Listen for manual shop settings updates
    const handleShopSettingsUpdate = () => {
      const stored = localStorage.getItem('shopSettings');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setShopSettings({
            ...parsed,
            createdAt: new Date(parsed.createdAt),
            updatedAt: new Date(parsed.updatedAt)
          });
        } catch (error) {
          console.error('Failed to parse updated shop settings:', error);
        }
      }
    };
    
    window.addEventListener('shopSettingsUpdated', handleShopSettingsUpdate);
    
    return cleanup;
  }, []);

  // Handle shop settings updates with proper sync
  const handleShopSettingsUpdate = async (newSettings: any) => {
    setShopSettings(newSettings);
    // Save to localStorage immediately for offline access
    localStorage.setItem('shopSettings', JSON.stringify(newSettings));
    // Trigger update event for other components
    window.dispatchEvent(new Event('shopSettingsUpdated'));
  };

  // Sync data to Supabase when it changes
  useEffect(() => {
    if (products.length > 0 && !isLoading) {
      stockService.initializeDailyStock(products);
    }
  }, [products, isLoading]);

  const handleLogin = (user: UserType) => {
    // Always require PIN authentication for all roles
    setShowPinAuth(true);
  };

  const handlePinAuthSuccess = (user: UserType) => {
    setCurrentUser(user);
    setCurrentApp('apps');
    setShowPinAuth(false);
  };
  
  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentApp('apps');
    setCart([]);
    setShowPinAuth(false);
    // Clear any cached authentication to force PIN prompt on next login
    localStorage.removeItem('lastPinAuth');
  };

  const handleAddToCart = (product: Product) => {
    if (product.isRestricted) {
      setPendingProduct(product);
      setShowAgeVerification(true);
      return;
    }
    
    addProductToCart(product);
  };

  const addProductToCart = (product: Product) => {
    const existingItem = cart.find(item => item.product.id === product.id);
    
    if (existingItem) {
      if (existingItem.quantity < product.stock) {
        setCart(cart.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ));
      } else {
        alert('Cannot add more items. Insufficient stock.');
      }
    } else {
      if (product.stock > 0) {
        setCart([...cart, { product, quantity: 1 }]);
      } else {
        alert('Product is out of stock.');
      }
    }
  };

  const handleAgeVerification = (isVerified: boolean, customerAge?: number) => {
    setShowAgeVerification(false);
    
    if (isVerified && pendingProduct) {
      addProductToCart(pendingProduct);
    }
    
    setPendingProduct(null);
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity === 0) {
      setCart(cart.filter(item => item.product.id !== productId));
    } else {
      const product = products.find(p => p.id === productId);
      if (product && quantity <= product.stock) {
        setCart(cart.map(item =>
          item.product.id === productId
            ? { ...item, quantity }
            : item
        ));
      } else {
        alert('Cannot add more items. Insufficient stock.');
      }
    }
  };

  const handleRemoveItem = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const handleApplyDiscount = (productId: string, discount: CartItem['discount']) => {
    setCart(cart.map(item =>
      item.product.id === productId
        ? { ...item, discount }
        : item
    ));
  };

  const handleCheckout = () => {
    if (cart.length === 0) {
      alert('Cart is empty');
      return;
    }
    setShowPaymentModal(true);
  };

  const handlePayment = async (paymentDetails: PaymentDetails) => {
    const subtotal = calculateDiscountedSubtotal(cart);
    const tax = calculateTax(cart);
    const total = calculateTotal(subtotal, tax);
    const totalCost = calculateTotalCost(cart);
    const grossProfit = calculateGrossProfit(subtotal, totalCost);
    const totalDiscount = calculateTotalDiscount(cart);
    const discountedItems = cart.filter(item => item.discount).length;

    const transaction: Transaction = {
      id: generateTransactionId(),
      timestamp: new Date(),
      items: [...cart],
      subtotal,
      tax,
      total,
      totalCost,
      grossProfit,
      paymentMethod: paymentDetails.method,
      paymentDetails,
      totalDiscount: totalDiscount > 0 ? totalDiscount : undefined,
      discountedItems: discountedItems > 0 ? discountedItems : undefined
    };

    try {
      // Save transaction to Supabase
      await SupabaseService.createTransaction(transaction, currentUser?.id);

      // Update product stock
      for (const item of cart) {
        const updatedProduct = {
          ...item.product,
          stock: item.product.stock - item.quantity
        };
        
        await SupabaseService.updateProductStock(
          item.product.id,
          -item.quantity,
          `Sale - Transaction ${transaction.id}`,
          currentUser?.id
        );
        
        // Update local products
        setProducts(products.map(p =>
          p.id === item.product.id ? updatedProduct : p
        ));
      }

      // Record in cash drawer
      cashDrawerService.recordTransaction(transaction);

      // Record stock movements
      stockService.recordSaleTransaction(transaction);

      // Update transactions
      setTransactions([transaction, ...transactions]);

      // Clear cart and show receipt
      setCart([]);
      setLastTransaction(transaction);
      setShowPaymentModal(false);
      setShowReceipt(true);
    } catch (error) {
      console.error('Error processing payment:', error);
      alert('Failed to process payment. Please try again.');
    }
  };

  const handleDataSync = (syncedData: any) => {
    if (syncedData.products) setProducts(syncedData.products);
    if (syncedData.transactions) setTransactions(syncedData.transactions);
    if (syncedData.suppliers) setSuppliers(syncedData.suppliers);
    if (syncedData.restockOrders) setRestockOrders(syncedData.restockOrders);
  };

  // Show loading screen while initializing
  if (isLoading) {
    return <LoadingSpinner fullScreen text="Initializing Sawahil POS..." />;
  }

  // Show login screen if not authenticated
  if (!currentUser) {
    return (
      <ErrorBoundary>
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
            <div className="text-center mb-8">
              <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-2xl">
                <span className="text-white font-bold text-2xl">
                  {shopSettings.shopName ? shopSettings.shopName.substring(0, 2).toUpperCase() : 'KH'}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">{shopSettings.shopName}</h1>
              <p className="text-gray-600">{shopSettings.shopDescription}</p>
              {authMethod === 'pin_code' && (
                <p className="text-sm text-blue-600 mt-2">PIN Authentication Enabled</p>
              )}
            </div>

            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-800 text-center mb-4">Select Your Role</h2>
              
              {[
                { role: 'admin' as UserRole, title: 'Administrator', description: 'Full system access', icon: Crown, color: 'from-purple-500 to-purple-600' },
                { role: 'manager' as UserRole, title: 'Manager', description: 'Inventory and reports', icon: Users, color: 'from-blue-500 to-blue-600' },
                { role: 'cashier' as UserRole, title: 'Cashier', description: 'POS operations', icon: UserIcon, color: 'from-green-500 to-green-600' }
              ].map((roleData) => {
                const Icon = roleData.icon;
                const roleUser = users.find(u => u.role === roleData.role) || {
                  id: `${roleData.role}-user`,
                  username: roleData.role,
                  email: `${roleData.role}@threedots.com`,
                  role: roleData.role,
                  firstName: roleData.title,
                  lastName: 'User',
                  isActive: true,
                  createdAt: new Date(),
                  authMethod: 'pin_code'
                };
                
                return (
                  <button
                    key={roleData.role}
                    onClick={() => handleLogin(roleUser)}
                    className={`w-full group relative bg-gradient-to-r ${roleData.color} hover:from-opacity-90 hover:to-opacity-90 text-white p-4 rounded-xl shadow-lg transform transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-300`}
                  >
                    <div className="flex items-center">
                      <Icon className="w-8 h-8 mr-4" />
                      <div className="text-left">
                        <h3 className="text-lg font-bold">{roleData.title}</h3>
                        <p className="text-sm text-white/90">{roleData.description}</p>
                        <p className="text-xs text-white/80 mt-1">PIN Required</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 text-center">
              <div className="flex items-center justify-center space-x-4 text-sm text-gray-500">
                <span>Secure Access</span>
                <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                <span>Role-Based</span>
                <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                <span>PIN Protected</span>
              </div>
            </div>
          </div>
        </div>
        
        {/* PIN Authentication Modal */}
        <PinAuthModal
          isOpen={showPinAuth}
          onSuccess={handlePinAuthSuccess}
          onClose={() => setShowPinAuth(false)}
        />
        
        <ChatbotGuide currentUser={currentUser} />
      </ErrorBoundary>
    );
  }

  // Main application content
  const renderCurrentApp = () => {
    switch (currentApp) {
      case 'apps':
        return <AppGrid currentUser={currentUser} onAppSelect={setCurrentApp} shopSettings={shopSettings} />;
      
      case 'pos':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
            <div className="lg:col-span-2">
              <div className="space-y-6">
                <ProductSearch products={products} onAddToCart={handleAddToCart} />
                <ProductGrid products={products} onAddToCart={handleAddToCart} />
              </div>
            </div>
            <div className="lg:col-span-1">
            <ShoppingCart
              items={cart}
              onUpdateQuantity={handleUpdateQuantity}
              onRemoveItem={handleRemoveItem}
              onApplyDiscount={handleApplyDiscount}
              onCheckout={handleCheckout}
              currentUser={currentUser}
            />
            </div>
          </div>
        );
      
      case 'dashboard':
        return (
          <div className="p-6">
            <Dashboard transactions={transactions} products={products} />
          </div>
        );
      
      case 'inventory':
        return (
          <div className="p-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
                <Package className="w-6 h-6 mr-2" />
                Current Inventory
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {products.map((product) => (
                  <div key={product.id} className="border border-gray-200 rounded-lg p-4">
                    {product.image && (
                      <img 
                        src={product.image} 
                        alt={product.name}
                        className="w-full h-32 object-cover rounded-lg mb-3"
                      />
                    )}
                    <h3 className="font-semibold text-gray-800 text-sm">{product.name}</h3>
                    <p className="text-gray-600 text-xs">{product.brand} • {product.size}</p>
                    <div className="mt-2 flex justify-between items-center">
                      <span className="text-blue-600 font-bold">{formatCurrency(product.price)}</span>
                      <span className={`text-sm font-medium ${
                        product.stock <= product.minStock ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {product.stock} in stock
                      </span>
                    </div>
                    {product.stock <= product.minStock && (
                      <div className="mt-2 text-xs text-red-600 bg-red-100 px-2 py-1 rounded">
                        Low Stock Alert
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      
      case 'products':
        return (
          <div className="p-6">
            <ProductManagement
              products={products}
              onUpdateProducts={setProducts}
              currentUser={currentUser}
            />
          </div>
        );
      
      case 'users':
        return (
          <div className="p-6">
            <UserManagement currentUser={currentUser} />
          </div>
        );
      
      case 'restock':
        return (
          <div className="p-6">
            <RestockManagement
              products={products}
              suppliers={suppliers}
              restockOrders={restockOrders}
              onUpdateProducts={setProducts}
              onUpdateSuppliers={setSuppliers}
              onUpdateRestockOrders={setRestockOrders}
              currentUser={currentUser}
            />
          </div>
        );
      
      case 'sync':
        return (
          <div className="p-6">
            <CloudSyncStatus
              transactions={transactions}
              products={products}
              restockOrders={restockOrders}
              suppliers={suppliers}
              onDataSync={handleDataSync}
            />
          </div>
        );
      
      case 'reports':
        return (
          <div className="p-6">
            <SalesReports transactions={transactions} products={products} />
          </div>
        );
      
      case 'history':
        return (
          <div className="p-6">
            <TransactionHistory transactions={transactions} />
          </div>
        );
      
      case 'stock':
        return (
          <div className="p-6">
            <StockReport products={products} transactions={transactions} />
          </div>
        );
      
      case 'cash':
        return (
          <div className="p-6">
            <CashDrawer currentUser={currentUser} transactions={transactions} />
          </div>
        );
      
      case 'profit':
        return (
          <div className="p-6">
            <ProfitAnalysis transactions={transactions} currentUser={currentUser} />
          </div>
        );
      
      case 'audit':
        return (
          <div className="p-6">
            <AuditTrail currentUser={currentUser} />
          </div>
        );
      
      case 'credit':
        return (
          <div className="p-6">
            <CreditSalesManagement currentUser={currentUser} />
          </div>
        );
      
      case 'refunds':
        return (
          <div className="p-6">
            <RefundManagement
              transactions={transactions}
              currentUser={currentUser}
              onUpdateProducts={setProducts}
            />
          </div>
        );
      
      case 'hr':
        return (
          <div className="p-6">
            <HumanResources currentUser={currentUser} />
          </div>
        );
      
      case 'backup':
        return (
          <div className="p-6">
            <BackupManager
              transactions={transactions}
              products={products}
              users={users}
              restockOrders={restockOrders}
              suppliers={suppliers}
            />
          </div>
        );
      
      case 'profile':
        return (
          <div className="p-6">
            <UserProfile user={currentUser} onUpdateUser={setCurrentUser} />
          </div>
        );
      
      case 'settings':
        return (
          <div className="p-6">
            <ShopSettings 
              settings={shopSettings} 
              onUpdateSettings={handleShopSettingsUpdate}
              currentUser={currentUser}
            />
          </div>
        );
      
      case 'help':
        return <HelpCenter currentUser={currentUser} onNavigateBack={() => setCurrentApp('apps')} />;
      
      default:
        return <AppGrid currentUser={currentUser} onAppSelect={setCurrentApp} shopSettings={shopSettings} />;
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        {currentUser && currentApp !== 'help' && (
          <header className="bg-white shadow-sm border-b border-gray-200">
            <div className="px-6 py-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => setCurrentApp('apps')}
                  className="flex items-center space-x-3 hover:bg-gray-100 rounded-lg p-2 transition-colors"
                >
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                    {shopSettings?.logo ? (
                      <img
                        src={shopSettings.logo}
                        alt="Shop Logo"
                        className="w-full h-full object-contain rounded-lg"
                        onError={(e) => {
                          console.error('Header logo failed to load:', shopSettings.logo);
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <span className="text-white font-bold text-lg">
                        {shopSettings.shopName ? shopSettings.shopName.substring(0, 2).toUpperCase() : 'KH'}
                      </span>
                    )}
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-gray-900">{shopSettings.shopName}</h1>
                    <p className="text-sm text-gray-600">{shopSettings.shopDescription}</p>
                  </div>
                </button>
                
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      {currentUser.firstName} {currentUser.lastName}
                    </p>
                    <p className="text-xs text-gray-600 capitalize">{currentUser.role}</p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>
          </header>
        )}

        {/* Main Content */}
        <main className="min-h-screen">
          {renderCurrentApp()}
        </main>

        {/* Modals */}
        <PaymentModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          onPayment={handlePayment}
          total={calculateTotal(calculateDiscountedSubtotal(cart), calculateTax(cart))}
        />

        <AgeVerificationModal
          isOpen={showAgeVerification}
          onConfirm={handleAgeVerification}
          productName={pendingProduct?.name || ''}
        />

        <Receipt
          isOpen={showReceipt}
          onClose={() => setShowReceipt(false)}
          transaction={lastTransaction}
          cashier={currentUser}
          shopSettings={shopSettings}
        />

        {/* Chatbot Guide */}
        <ChatbotGuide currentUser={currentUser} />
      </div>
    </ErrorBoundary>
  );
}

export default App;