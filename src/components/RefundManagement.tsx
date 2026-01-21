import React, { useState, useEffect } from 'react';
import { RotateCcw, Search, Eye, X, Save, AlertTriangle, CheckCircle, Package, RefreshCw, Wifi, WifiOff, Download } from 'lucide-react';
import { RefundTransaction, RefundItem, Transaction, PaymentMethod } from '../types';
import { formatCurrency } from '../utils/calculations';
import { AuditLogger } from '../utils/auditLogger';
import { SupabaseService } from '../services/supabaseService';
import { ExcelExportService } from '../utils/excelExport';

interface RefundManagementProps {
  transactions: Transaction[];
  currentUser?: any;
  onUpdateProducts?: (products: any[]) => void;
}

export default function RefundManagement({ transactions, currentUser, onUpdateProducts }: RefundManagementProps) {
  const [refunds, setRefunds] = useState<RefundTransaction[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showRefundForm, setShowRefundForm] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [selectedRefund, setSelectedRefund] = useState<RefundTransaction | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [auditLogger] = useState(() => AuditLogger.getInstance());

  const [refundForm, setRefundForm] = useState({
    refundMethod: 'cash' as PaymentMethod,
    reason: '',
    notes: '',
    refundItems: [] as RefundItem[]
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
    loadRefunds();
    
    // Auto-refresh every 30 seconds if online
    const interval = setInterval(() => {
      if (isOnline) {
        loadRefunds();
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [isOnline]);

  const loadRefunds = async () => {
    try {
      // Load from Supabase first
      const refundsData = await SupabaseService.getRefundTransactions();
      setRefunds(refundsData);
      setLastSyncTime(new Date());
      
      // Save to localStorage as backup
      localStorage.setItem('refundTransactions', JSON.stringify(refundsData));
    } catch (error) {
      console.error('Failed to load refunds from Supabase:', error);
      // Fallback to localStorage
      const stored = localStorage.getItem('refundTransactions');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setRefunds(parsed.map((r: any) => ({
            ...r,
            processedAt: new Date(r.processedAt)
          })));
        } catch (error) {
          console.error('Failed to load refunds from localStorage:', error);
        }
      }
    }
  };

  const handleManualRefresh = async () => {
    if (!isOnline) {
      alert('Cannot refresh while offline. Please check your internet connection.');
      return;
    }

    setIsLoading(true);
    try {
      await loadRefunds();
      alert('Refund data refreshed successfully!');
    } catch (error) {
      console.error('Failed to refresh refund data:', error);
      alert('Failed to refresh data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const saveRefunds = (newRefunds: RefundTransaction[]) => {
    setRefunds(newRefunds);
    localStorage.setItem('refundTransactions', JSON.stringify(newRefunds));
  };

  const handleStartRefund = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setRefundForm({
      refundMethod: transaction.paymentMethod,
      reason: '',
      notes: '',
      refundItems: transaction.items.map(item => ({
        productId: item.product.id,
        productName: item.product.name,
        quantity: 0, // Start with 0, user selects what to refund
        unitPrice: item.product.price,
        totalRefund: 0,
        reason: ''
      }))
    });
    setShowRefundForm(true);
  };

  const updateRefundItem = (index: number, field: keyof RefundItem, value: any) => {
    const updatedItems = [...refundForm.refundItems];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    
    // Auto-calculate total refund
    if (field === 'quantity') {
      updatedItems[index].totalRefund = updatedItems[index].unitPrice * value;
    }
    
    setRefundForm({ ...refundForm, refundItems: updatedItems });
  };

  const handleSubmitRefund = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedTransaction) return;

    const itemsToRefund = refundForm.refundItems.filter(item => item.quantity > 0);
    
    if (itemsToRefund.length === 0) {
      alert('Please select at least one item to refund');
      return;
    }

    // Validate quantities
    for (const refundItem of itemsToRefund) {
      const originalItem = selectedTransaction.items.find(item => item.product.id === refundItem.productId);
      if (!originalItem || refundItem.quantity > originalItem.quantity) {
        alert(`Cannot refund more than ${originalItem?.quantity || 0} units of ${refundItem.productName}`);
        return;
      }
    }

    const totalRefundAmount = itemsToRefund.reduce((sum, item) => sum + item.totalRefund, 0);

    const refundTransaction: RefundTransaction = {
      id: `REF${Date.now().toString().slice(-6)}`,
      originalTransactionId: selectedTransaction.id,
      refundAmount: totalRefundAmount,
      refundMethod: refundForm.refundMethod,
      reason: refundForm.reason,
      refundedItems: itemsToRefund,
      processedBy: currentUser?.id || 'unknown',
      processedAt: new Date(),
      status: 'completed',
      notes: refundForm.notes || undefined
    };

    try {
      // Save to Supabase
      await SupabaseService.createRefundTransaction(refundTransaction);
      
      // Add refund to local list
      const updatedRefunds = [refundTransaction, ...refunds];
      setRefunds(updatedRefunds);
      saveRefunds(updatedRefunds);

      // Log the transaction audit trail
      if (currentUser) {
        auditLogger.logAction(
          currentUser,
          'create',
          'refund',
          refundTransaction.id,
          `Refund for Transaction ${selectedTransaction.id}`,
          [{
            field: 'refundAmount',
            fieldLabel: 'Refund Amount',
            oldValue: null,
            newValue: formatCurrency(totalRefundAmount),
            changeType: 'added'
          }, {
            field: 'reason',
            fieldLabel: 'Refund Reason',
            oldValue: null,
            newValue: refundForm.reason,
            changeType: 'added'
          }]
        );
      }

      // Reset form and close modal
      setShowRefundForm(false);
      setSelectedTransaction(null);
      setRefundForm({
        refundMethod: 'cash',
        reason: '',
        notes: '',
        refundItems: []
      });

      alert('Refund processed successfully!');
    } catch (error) {
      console.error('Error processing refund:', error);
      alert('Failed to process refund. Please try again.');
    }
  };

  const exportRefundReport = () => {
    const reportData = [
      ['SAWAHIL POS - REFUND REPORT'],
      ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
      ['Total Refunds', refunds.length.toString()],
      ['Total Refund Amount', formatCurrency(refunds.reduce((sum, r) => sum + r.refundAmount, 0))],
      [''],
      ['Refund ID', 'Original Transaction', 'Refund Amount (KSh)', 'Refund Method', 'Reason', 'Processed Date', 'Status', 'Notes'],
      ...refunds.map(refund => [
        refund.id,
        refund.originalTransactionId,
        refund.refundAmount.toFixed(2),
        refund.refundMethod,
        refund.reason,
        refund.processedAt.toLocaleDateString(),
        refund.status,
        refund.notes || 'N/A'
      ])
    ];

    ExcelExportService.downloadExcel(reportData, `refund_report_${new Date().toISOString().split('T')[0]}`);
  };

  const filteredTransactions = transactions.filter(transaction =>
    transaction.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    transaction.items.some(item => 
      item.product.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  const filteredRefunds = refunds.filter(refund =>
    refund.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    refund.originalTransactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    refund.reason.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const totalRefundsToday = refunds
    .filter(r => r.processedAt.toDateString() === new Date().toDateString())
    .reduce((sum, r) => sum + r.refundAmount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-xl shadow-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Refund Management</h1>
            <p className="text-orange-100">Process returns and manage refund transactions</p>
            <div className="flex items-center mt-2 space-x-2">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-green-300" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-300" />
              )}
              <span className="text-orange-100 text-sm">
                {isOnline ? 'Online' : 'Offline'} • 
                {lastSyncTime ? ` Last sync: ${lastSyncTime.toLocaleTimeString()}` : ' Not synced'}
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{formatCurrency(totalRefundsToday)}</div>
            <div className="text-orange-100 text-sm">Today's Refunds</div>
            <div className="text-orange-200 text-xs">{refunds.length} total refunds</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Refund Processing</h2>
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
              onClick={exportRefundReport}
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
                  Refund data will sync automatically when connection is restored.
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
            placeholder="Search transactions or refunds..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Recent Transactions for Refund */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Transactions (Available for Refund)</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Transaction ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Items
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payment Method
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredTransactions.slice(0, 10).map((transaction) => {
                  const hasRefund = refunds.some(r => r.originalTransactionId === transaction.id);
                  
                  return (
                    <tr key={transaction.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {transaction.id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {transaction.timestamp.toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {transaction.items.length} items
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(transaction.total)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize bg-blue-100 text-blue-800">
                          {transaction.paymentMethod}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleStartRefund(transaction)}
                            disabled={hasRefund}
                            className="text-orange-600 hover:text-orange-900 disabled:text-gray-400 disabled:cursor-not-allowed flex items-center"
                          >
                            <RotateCcw className="w-4 h-4 mr-1" />
                            {hasRefund ? 'Refunded' : 'Refund'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredTransactions.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <RotateCcw className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No transactions available for refund.</p>
            </div>
          )}
        </div>

        {/* Refund History */}
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Refund History</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Refund ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Original Transaction
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Refund Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Method
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Reason
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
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
                {filteredRefunds.map((refund) => (
                  <tr key={refund.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {refund.id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {refund.originalTransactionId}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-600">
                      {formatCurrency(refund.refundAmount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize bg-blue-100 text-blue-800">
                        {refund.refundMethod}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                      {refund.reason}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {refund.processedAt.toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(refund.status)}`}>
                        {refund.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => setSelectedRefund(refund)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredRefunds.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <RotateCcw className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No refunds found.</p>
            </div>
          )}
        </div>
      </div>

      {/* Refund Form Modal */}
      {showRefundForm && selectedTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-4xl w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Process Refund</h3>
              <button
                onClick={() => setShowRefundForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium text-blue-800 mb-2">Original Transaction</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-blue-600">Transaction ID:</span>
                  <span className="ml-2 font-medium">{selectedTransaction.id}</span>
                </div>
                <div>
                  <span className="text-blue-600">Date:</span>
                  <span className="ml-2">{selectedTransaction.timestamp.toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-blue-600">Total:</span>
                  <span className="ml-2 font-medium">{formatCurrency(selectedTransaction.total)}</span>
                </div>
                <div>
                  <span className="text-blue-600">Payment:</span>
                  <span className="ml-2 capitalize">{selectedTransaction.paymentMethod}</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmitRefund} className="space-y-6">
              {/* Refund Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Refund Method *
                  </label>
                  <select
                    value={refundForm.refundMethod}
                    onChange={(e) => setRefundForm({ ...refundForm, refundMethod: e.target.value as PaymentMethod })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="mpesa">M-Pesa</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Refund Reason *
                  </label>
                  <select
                    value={refundForm.reason}
                    onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select Reason</option>
                    <option value="Defective Product">Defective Product</option>
                    <option value="Wrong Item">Wrong Item</option>
                    <option value="Customer Changed Mind">Customer Changed Mind</option>
                    <option value="Expired Product">Expired Product</option>
                    <option value="Damaged in Transit">Damaged in Transit</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {/* Items to Refund */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-4">Select Items to Refund</h4>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Original Qty</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Refund Qty</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Unit Price</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Refund Amount</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Reason</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {refundForm.refundItems.map((refundItem, index) => {
                        const originalItem = selectedTransaction.items.find(item => item.product.id === refundItem.productId);
                        
                        return (
                          <tr key={index}>
                            <td className="px-4 py-2">
                              <div className="text-sm font-medium text-gray-900">{refundItem.productName}</div>
                              <div className="text-sm text-gray-500">{originalItem?.product.brand} • {originalItem?.product.size}</div>
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-900">
                              {originalItem?.quantity || 0}
                            </td>
                            <td className="px-4 py-2">
                              <input
                                type="number"
                                value={refundItem.quantity}
                                onChange={(e) => updateRefundItem(index, 'quantity', parseInt(e.target.value) || 0)}
                                className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                                min="0"
                                max={originalItem?.quantity || 0}
                              />
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-900">
                              {formatCurrency(refundItem.unitPrice)}
                            </td>
                            <td className="px-4 py-2 text-sm font-medium text-red-600">
                              {formatCurrency(refundItem.totalRefund)}
                            </td>
                            <td className="px-4 py-2">
                              <input
                                type="text"
                                value={refundItem.reason}
                                onChange={(e) => updateRefundItem(index, 'reason', e.target.value)}
                                placeholder="Specific reason"
                                className="w-32 px-2 py-1 border border-gray-300 rounded text-sm"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex justify-between items-center text-lg font-bold">
                    <span>Total Refund Amount:</span>
                    <span className="text-red-600">
                      {formatCurrency(refundForm.refundItems.reduce((sum, item) => sum + item.totalRefund, 0))}
                    </span>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes
                </label>
                <textarea
                  value={refundForm.notes}
                  onChange={(e) => setRefundForm({ ...refundForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Any additional notes about this refund..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowRefundForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={refundForm.refundItems.filter(item => item.quantity > 0).length === 0}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Process Refund
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Refund Details Modal */}
      {selectedRefund && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Refund Details</h3>
              <button
                onClick={() => setSelectedRefund(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Refund Summary */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Refund ID</label>
                  <p className="text-gray-900">{selectedRefund.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Original Transaction</label>
                  <p className="text-gray-900">{selectedRefund.originalTransactionId}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Refund Amount</label>
                  <p className="text-lg font-bold text-red-600">{formatCurrency(selectedRefund.refundAmount)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Refund Method</label>
                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize bg-blue-100 text-blue-800">
                    {selectedRefund.refundMethod}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Processed Date</label>
                  <p className="text-gray-900">{selectedRefund.processedAt.toLocaleString()}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(selectedRefund.status)}`}>
                    {selectedRefund.status}
                  </span>
                </div>
              </div>

              {/* Refund Reason */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Refund Reason</label>
                <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{selectedRefund.reason}</p>
              </div>

              {/* Refunded Items */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Refunded Items</label>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Unit Price</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total Refund</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Reason</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {selectedRefund.refundedItems.map((item, index) => (
                        <tr key={index}>
                          <td className="px-4 py-2 text-sm font-medium text-gray-900">
                            {item.productName}
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900">{item.quantity}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">{formatCurrency(item.unitPrice)}</td>
                          <td className="px-4 py-2 text-sm font-medium text-red-600">{formatCurrency(item.totalRefund)}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">{item.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Notes */}
              {selectedRefund.notes && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                  <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{selectedRefund.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}