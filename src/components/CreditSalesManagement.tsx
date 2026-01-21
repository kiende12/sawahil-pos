import React, { useState, useEffect } from 'react';
import { CreditCard, UserPlus, Phone, Mail, Calendar, DollarSign, AlertTriangle, CheckCircle, Search, Plus, Eye, X, Save, RefreshCw, Wifi, WifiOff, Download } from 'lucide-react';
import { CreditSale, TrustedCustomer, CreditPayment, PaymentMethod } from '../types';
import { formatCurrency } from '../utils/calculations';
import { ValidationService } from '../utils/validation';
import { AuditLogger } from '../utils/auditLogger';
import { SupabaseService } from '../services/supabaseService';
import { ExcelExportService } from '../utils/excelExport';

interface CreditSalesManagementProps {
  currentUser?: any;
}

export default function CreditSalesManagement({ currentUser }: CreditSalesManagementProps) {
  const [activeTab, setActiveTab] = useState<'customers' | 'sales' | 'payments'>('customers');
  const [trustedCustomers, setTrustedCustomers] = useState<TrustedCustomer[]>([]);
  const [creditSales, setCreditSales] = useState<CreditSale[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [selectedCreditSale, setSelectedCreditSale] = useState<CreditSale | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<TrustedCustomer | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [auditLogger] = useState(() => AuditLogger.getInstance());

  const [customerForm, setCustomerForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    creditLimit: 5000,
    notes: ''
  });

  const [paymentForm, setPaymentForm] = useState({
    amount: 0,
    paymentMethod: 'cash' as PaymentMethod,
    notes: ''
  });

  // Monitor online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    loadData();
    
    // Auto-refresh every 30 seconds if online
    const interval = setInterval(() => {
      if (isOnline) {
        loadData();
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [isOnline]);

  const loadData = async () => {
    try {
      // Load from Supabase first
      const [customersData, salesData, paymentsData] = await Promise.all([
        SupabaseService.getTrustedCustomers(),
        SupabaseService.getCreditSales(),
        SupabaseService.getCreditPayments()
      ]);
      
      setTrustedCustomers(customersData);
      
      // Combine sales with their payments
      const salesWithPayments = salesData.map(sale => {
        const salePayments = paymentsData.filter(payment => payment.creditSaleId === sale.id);
        const customer = customersData.find(c => c.id === sale.customerId);
        
        return {
          ...sale,
          customerName: customer?.name || 'Unknown Customer',
          customerPhone: customer?.phone || '',
          customerEmail: customer?.email,
          payments: salePayments
        };
      });
      
      setCreditSales(salesWithPayments);
      setLastSyncTime(new Date());
      
      // Save to localStorage as backup
      localStorage.setItem('trustedCustomers', JSON.stringify(customersData));
      localStorage.setItem('creditSales', JSON.stringify(salesWithPayments));
    } catch (error) {
      console.error('Failed to load credit sales data from Supabase:', error);
      // Fallback to localStorage
      loadDataFromLocal();
    }
  };

  const loadDataFromLocal = () => {
    try {
      const storedCustomers = localStorage.getItem('trustedCustomers');
      if (storedCustomers) {
        const parsed = JSON.parse(storedCustomers);
        setTrustedCustomers(parsed.map((c: any) => ({
          ...c,
          createdAt: new Date(c.createdAt)
        })));
      }

      const storedCreditSales = localStorage.getItem('creditSales');
      if (storedCreditSales) {
        const parsed = JSON.parse(storedCreditSales);
        setCreditSales(parsed.map((s: any) => ({
          ...s,
          dueDate: new Date(s.dueDate),
          createdAt: new Date(s.createdAt),
          payments: s.payments?.map((p: any) => ({
            ...p,
            paymentDate: new Date(p.paymentDate)
          })) || []
        })));
      }
    } catch (error) {
      console.error('Failed to load data from localStorage:', error);
    }
  };

  const handleManualRefresh = async () => {
    if (!isOnline) {
      alert('Cannot refresh while offline. Please check your internet connection.');
      return;
    }

    setIsLoading(true);
    try {
      await loadData();
      alert('Credit sales data refreshed successfully!');
    } catch (error) {
      console.error('Failed to refresh credit sales data:', error);
      alert('Failed to refresh data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const saveCustomers = (customers: TrustedCustomer[]) => {
    setTrustedCustomers(customers);
    localStorage.setItem('trustedCustomers', JSON.stringify(customers));
  };

  const saveCreditSales = (sales: CreditSale[]) => {
    setCreditSales(sales);
    localStorage.setItem('creditSales', JSON.stringify(sales));
  };

  const handleSubmitCustomer = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    const phoneValidation = ValidationService.validatePhone(customerForm.phone);
    if (!phoneValidation.isValid) {
      alert(phoneValidation.errors.join('\n'));
      return;
    }

    if (customerForm.email) {
      const emailValidation = ValidationService.validateEmail(customerForm.email);
      if (!emailValidation.isValid) {
        alert(emailValidation.errors.join('\n'));
        return;
      }
    }

    const newCustomer: TrustedCustomer = {
      id: editingCustomer?.id || crypto.randomUUID(),
      name: customerForm.name.trim(),
      phone: customerForm.phone.trim(),
      email: customerForm.email.trim() || undefined,
      address: customerForm.address.trim() || undefined,
      creditLimit: customerForm.creditLimit,
      currentBalance: editingCustomer?.currentBalance || 0,
      isActive: true,
      createdAt: editingCustomer?.createdAt || new Date(),
      notes: customerForm.notes.trim() || undefined
    };

    try {
      if (editingCustomer) {
        await SupabaseService.updateTrustedCustomer(editingCustomer.id, newCustomer);
        
        // Log audit trail
        if (currentUser) {
          const changes = AuditLogger.compareObjects(editingCustomer, newCustomer, {
            name: 'Customer Name',
            phone: 'Phone Number',
            email: 'Email',
            address: 'Address',
            creditLimit: 'Credit Limit',
            notes: 'Notes'
          });

          auditLogger.logAction(
            currentUser,
            'update',
            'customer',
            newCustomer.id,
            newCustomer.name,
            changes
          );
        }
        
        const updatedCustomers = trustedCustomers.map(c =>
          c.id === editingCustomer.id ? newCustomer : c
        );
        setTrustedCustomers(updatedCustomers);
        saveCustomers(updatedCustomers);
      } else {
        const createdCustomer = await SupabaseService.createTrustedCustomer(newCustomer);
        
        // Log audit trail
        if (currentUser) {
          auditLogger.logAction(
            currentUser,
            'create',
            'customer',
            createdCustomer.id,
            createdCustomer.name,
            []
          );
        }
        
        const updatedCustomers = [createdCustomer, ...trustedCustomers];
        setTrustedCustomers(updatedCustomers);
        saveCustomers(updatedCustomers);
      }

      resetCustomerForm();
      setShowCustomerForm(false);
      alert('Customer saved successfully!');
    } catch (error) {
      console.error('Error saving customer:', error);
      alert('Failed to save customer. Please try again.');
    }
  };

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCreditSale || paymentForm.amount <= 0) return;

    const payment: CreditPayment = {
      id: crypto.randomUUID(),
      creditSaleId: selectedCreditSale.id,
      amount: paymentForm.amount,
      paymentMethod: paymentForm.paymentMethod,
      paymentDate: new Date(),
      receivedBy: currentUser?.id || 'unknown',
      notes: paymentForm.notes || undefined
    };

    const totalPaid = selectedCreditSale.payments.reduce((sum, p) => sum + p.amount, 0) + payment.amount;
    const newStatus: CreditSale['status'] = 
      totalPaid >= selectedCreditSale.amount ? 'paid' :
      totalPaid > 0 ? 'partial' : 'pending';

    const updatedSale: CreditSale = {
      ...selectedCreditSale,
      payments: [...selectedCreditSale.payments, payment],
      status: newStatus
    };

    try {
      // Save payment to Supabase
      await SupabaseService.createCreditPayment(payment);
      
      // Update customer balance
      const customer = trustedCustomers.find(c => c.id === selectedCreditSale.customerId);
      if (customer) {
        const updatedCustomer = {
          ...customer,
          currentBalance: customer.currentBalance - payment.amount
        };
        
        await SupabaseService.updateTrustedCustomer(customer.id, updatedCustomer);
        
        const updatedCustomers = trustedCustomers.map(c =>
          c.id === customer.id ? updatedCustomer : c
        );
        setTrustedCustomers(updatedCustomers);
        saveCustomers(updatedCustomers);
      }
      
      // Update local sales data
      const updatedSales = creditSales.map(s =>
        s.id === selectedCreditSale.id ? updatedSale : s
      );
      setCreditSales(updatedSales);
      saveCreditSales(updatedSales);

      // Log audit trail
      if (currentUser) {
        auditLogger.logAction(
          currentUser,
          'create',
          'credit_payment',
          payment.id,
          `Payment for ${selectedCreditSale.customerName}`,
          [{
            field: 'amount',
            fieldLabel: 'Payment Amount',
            oldValue: null,
            newValue: formatCurrency(payment.amount),
            changeType: 'added'
          }]
        );
      }

      resetPaymentForm();
      setShowPaymentForm(false);
      setSelectedCreditSale(null);
      alert('Payment recorded successfully!');
    } catch (error) {
      console.error('Error recording payment:', error);
      alert('Failed to record payment. Please try again.');
    }
  };

  const resetCustomerForm = () => {
    setCustomerForm({
      name: '',
      phone: '',
      email: '',
      address: '',
      creditLimit: 5000,
      notes: ''
    });
    setEditingCustomer(null);
  };

  const resetPaymentForm = () => {
    setPaymentForm({
      amount: 0,
      paymentMethod: 'cash',
      notes: ''
    });
  };

  const startEditCustomer = (customer: TrustedCustomer) => {
    setCustomerForm({
      name: customer.name,
      phone: customer.phone,
      email: customer.email || '',
      address: customer.address || '',
      creditLimit: customer.creditLimit,
      notes: customer.notes || ''
    });
    setEditingCustomer(customer);
    setShowCustomerForm(true);
  };

  const exportCreditReport = () => {
    const reportData = [
      ['SAWAHIL POS - CREDIT SALES REPORT'],
      ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
      ['Total Customers', trustedCustomers.length.toString()],
      ['Total Credit Sales', creditSales.length.toString()],
      ['Total Outstanding', formatCurrency(totalOutstanding)],
      [''],
      ['TRUSTED CUSTOMERS'],
      ['Customer Name', 'Phone', 'Email', 'Credit Limit (KSh)', 'Current Balance (KSh)', 'Available Credit (KSh)', 'Status'],
      ...trustedCustomers.map(customer => [
        customer.name,
        customer.phone,
        customer.email || 'N/A',
        customer.creditLimit.toFixed(2),
        customer.currentBalance.toFixed(2),
        (customer.creditLimit - customer.currentBalance).toFixed(2),
        customer.isActive ? 'Active' : 'Inactive'
      ]),
      [''],
      ['CREDIT SALES'],
      ['Sale ID', 'Customer', 'Amount (KSh)', 'Amount Paid (KSh)', 'Balance (KSh)', 'Due Date', 'Status', 'Created Date'],
      ...creditSales.map(sale => {
        const totalPaid = sale.payments.reduce((sum, p) => sum + p.amount, 0);
        const balance = sale.amount - totalPaid;
        return [
          sale.id,
          sale.customerName,
          sale.amount.toFixed(2),
          totalPaid.toFixed(2),
          balance.toFixed(2),
          sale.dueDate.toLocaleDateString(),
          sale.status,
          sale.createdAt.toLocaleDateString()
        ];
      })
    ];

    ExcelExportService.downloadExcel(reportData, `credit_sales_report_${new Date().toISOString().split('T')[0]}`);
  };

  const filteredCustomers = trustedCustomers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone.includes(searchTerm) ||
    (customer.email && customer.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredCreditSales = creditSales.filter(sale =>
    sale.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sale.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    sale.transactionId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'partial': return 'bg-blue-100 text-blue-800';
      case 'paid': return 'bg-green-100 text-green-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const totalOutstanding = creditSales
    .filter(sale => sale.status !== 'paid')
    .reduce((sum, sale) => {
      const totalPaid = sale.payments.reduce((paidSum, payment) => paidSum + payment.amount, 0);
      return sum + (sale.amount - totalPaid);
    }, 0);

  const overdueCount = creditSales.filter(sale => 
    sale.status !== 'paid' && new Date() > sale.dueDate
  ).length;

  return (
    <div className="space-y-6">
      {/* Header with Summary */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl shadow-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Credit Sales Management</h1>
            <p className="text-blue-100">Manage trusted customers and credit transactions</p>
            <div className="flex items-center mt-2 space-x-2">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-green-300" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-300" />
              )}
              <span className="text-blue-100 text-sm">
                {isOnline ? 'Online' : 'Offline'} • 
                {lastSyncTime ? ` Last sync: ${lastSyncTime.toLocaleTimeString()}` : ' Not synced'}
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{formatCurrency(totalOutstanding)}</div>
            <div className="text-blue-100 text-sm">Outstanding Credit</div>
            {overdueCount > 0 && (
              <div className="mt-2 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                {overdueCount} OVERDUE
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        {/* Tab Navigation */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex space-x-1">
          <button
            onClick={() => setActiveTab('customers')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
              activeTab === 'customers'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <UserPlus className="w-4 h-4 mr-2" />
            Trusted Customers ({trustedCustomers.length})
          </button>
          <button
            onClick={() => setActiveTab('sales')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
              activeTab === 'sales'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <CreditCard className="w-4 h-4 mr-2" />
            Credit Sales ({creditSales.length})
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
              activeTab === 'payments'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <DollarSign className="w-4 h-4 mr-2" />
            Payment History
          </button>
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={handleManualRefresh}
              disabled={isLoading || !isOnline}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              {isLoading ? 'Syncing...' : 'Refresh'}
            </button>
            <button
              onClick={exportCreditReport}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </button>
          </div>
        </div>

        {/* Sync Status Alert */}
        {!isOnline && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <WifiOff className="w-5 h-5 text-yellow-600 mr-2" />
              <div>
                <h4 className="font-medium text-yellow-800">Offline Mode</h4>
                <p className="text-sm text-yellow-700">
                  Credit sales data will sync automatically when connection is restored.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Trusted Customers Tab */}
        {activeTab === 'customers' && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-800">Trusted Customers</h3>
              <button
                onClick={() => setShowCustomerForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Customer
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Credit Limit
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Current Balance
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Available Credit
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredCustomers.map((customer) => {
                    const availableCredit = customer.creditLimit - customer.currentBalance;
                    const isOverLimit = customer.currentBalance > customer.creditLimit;
                    
                    return (
                      <tr key={customer.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{customer.name}</div>
                            <div className="text-sm text-gray-500">ID: {customer.id.slice(-8)}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            <div className="flex items-center">
                              <Phone className="w-4 h-4 mr-1 text-gray-400" />
                              {customer.phone}
                            </div>
                            {customer.email && (
                              <div className="flex items-center mt-1">
                                <Mail className="w-4 h-4 mr-1 text-gray-400" />
                                {customer.email}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {formatCurrency(customer.creditLimit)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`font-medium ${
                            customer.currentBalance > 0 ? 'text-red-600' : 'text-gray-900'
                          }`}>
                            {formatCurrency(customer.currentBalance)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`font-medium ${
                            isOverLimit ? 'text-red-600' : 'text-green-600'
                          }`}>
                            {formatCurrency(availableCredit)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            !customer.isActive ? 'bg-red-100 text-red-800' :
                            isOverLimit ? 'bg-red-100 text-red-800' :
                            customer.currentBalance > customer.creditLimit * 0.8 ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {!customer.isActive ? 'Inactive' :
                             isOverLimit ? 'Over Limit' :
                             customer.currentBalance > customer.creditLimit * 0.8 ? 'Near Limit' :
                             'Good Standing'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => startEditCustomer(customer)}
                            className="text-blue-600 hover:text-blue-900"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredCustomers.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <UserPlus className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No trusted customers found.</p>
              </div>
            )}
          </div>
        )}

        {/* Credit Sales Tab */}
        {activeTab === 'sales' && (
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Credit Sales</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Sale ID
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Paid
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Balance
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Due Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredCreditSales.map((sale) => {
                    const totalPaid = sale.payments.reduce((sum, p) => sum + p.amount, 0);
                    const balance = sale.amount - totalPaid;
                    const isOverdue = new Date() > sale.dueDate && sale.status !== 'paid';
                    
                    return (
                      <tr key={sale.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {sale.id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{sale.customerName}</div>
                            <div className="text-sm text-gray-500">{sale.customerPhone}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {formatCurrency(sale.amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                          {formatCurrency(totalPaid)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`font-medium ${balance > 0 ? 'text-red-600' : 'text-gray-900'}`}>
                            {formatCurrency(balance)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div className={isOverdue ? 'text-red-600 font-medium' : ''}>
                            {sale.dueDate.toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            isOverdue ? 'bg-red-100 text-red-800' : getStatusColor(sale.status)
                          }`}>
                            {isOverdue ? 'Overdue' : sale.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => setSelectedCreditSale(sale)}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {sale.status !== 'paid' && (
                              <button
                                onClick={() => {
                                  setSelectedCreditSale(sale);
                                  setShowPaymentForm(true);
                                }}
                                className="text-green-600 hover:text-green-900"
                              >
                                <DollarSign className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredCreditSales.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <CreditCard className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No credit sales found.</p>
              </div>
            )}
          </div>
        )}

        {/* Payment History Tab */}
        {activeTab === 'payments' && (
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Payment History</h3>
            <div className="space-y-4">
              {creditSales.flatMap(sale => 
                sale.payments.map(payment => ({ ...payment, sale }))
              ).sort((a, b) => b.paymentDate.getTime() - a.paymentDate.getTime()).map((payment) => (
                <div key={payment.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900">
                        {formatCurrency(payment.amount)} from {payment.sale.customerName}
                      </div>
                      <div className="text-sm text-gray-500">
                        {payment.paymentDate.toLocaleDateString()} • {payment.paymentDate.toLocaleTimeString()}
                      </div>
                      <div className="text-sm text-gray-500">
                        Credit Sale: {payment.sale.id}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${
                        payment.paymentMethod === 'cash' ? 'bg-green-100 text-green-800' :
                        payment.paymentMethod === 'card' ? 'bg-blue-100 text-blue-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {payment.paymentMethod}
                      </span>
                    </div>
                  </div>
                  {payment.notes && (
                    <div className="mt-2 text-sm text-gray-600">
                      Notes: {payment.notes}
                    </div>
                  )}
                </div>
              ))}

              {creditSales.flatMap(sale => sale.payments).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <DollarSign className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No payment history found.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Customer Modal */}
      {showCustomerForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {editingCustomer ? 'Edit Trusted Customer' : 'Add Trusted Customer'}
              </h3>
              <button
                onClick={() => {
                  setShowCustomerForm(false);
                  resetCustomerForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmitCustomer} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerForm.name}
                    onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerForm.phone}
                    onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={customerForm.email}
                    onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Credit Limit (KSh) *
                  </label>
                  <input
                    type="number"
                    required
                    value={customerForm.creditLimit}
                    onChange={(e) => setCustomerForm({ ...customerForm, creditLimit: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                    step="100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address (Optional)
                </label>
                <textarea
                  value={customerForm.address}
                  onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={customerForm.notes}
                  onChange={(e) => setCustomerForm({ ...customerForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Any additional notes about this customer..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCustomerForm(false);
                    resetCustomerForm();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editingCustomer ? 'Update Customer' : 'Add Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentForm && selectedCreditSale && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Record Payment</h3>
              <button
                onClick={() => setShowPaymentForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="text-sm">
                <div className="font-medium text-blue-800">Customer: {selectedCreditSale.customerName}</div>
                <div className="text-blue-700">
                  Outstanding: {formatCurrency(
                    selectedCreditSale.amount - selectedCreditSale.payments.reduce((sum, p) => sum + p.amount, 0)
                  )}
                </div>
              </div>
            </div>

            <form onSubmit={handlePayment} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Amount (KSh) *
                </label>
                <input
                  type="number"
                  required
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({ ...paymentForm, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="0"
                  step="0.01"
                  max={selectedCreditSale.amount - selectedCreditSale.payments.reduce((sum, p) => sum + p.amount, 0)}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Method *
                </label>
                <select
                  value={paymentForm.paymentMethod}
                  onChange={(e) => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value as PaymentMethod })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="mpesa">M-Pesa</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowPaymentForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}