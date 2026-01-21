import React, { useState } from 'react';
import { Clock, Search, Filter, Eye, Download } from 'lucide-react';
import { Transaction } from '../types';
import { formatCurrency } from '../utils/calculations';

interface TransactionHistoryProps {
  transactions: Transaction[];
}

export default function TransactionHistory({ transactions }: TransactionHistoryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMethod, setFilterMethod] = useState('all');
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = transaction.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.items.some(item => 
        item.product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.product.brand.toLowerCase().includes(searchTerm.toLowerCase())
      );
    
    const matchesFilter = filterMethod === 'all' || transaction.paymentMethod === filterMethod;
    
    return matchesSearch && matchesFilter;
  });

  const getPaymentMethodColor = (method: string) => {
    switch (method) {
      case 'cash': return 'bg-green-100 text-green-800';
      case 'card': return 'bg-blue-100 text-blue-800';
      case 'mpesa': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <Clock className="w-6 h-6 text-blue-600 mr-2" />
            <h2 className="text-2xl font-bold text-gray-800">Transaction History</h2>
          </div>
          <div className="text-sm text-gray-600">
            {filteredTransactions.length} of {transactions.length} transactions
          </div>
        </div>

        {/* Search and Filter */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="md:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search by transaction ID or product..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
                inputMode="search"
                autoComplete="off"
              />
            </div>
          </div>
          <div>
            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
              className="w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Payment Methods</option>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="mpesa">M-Pesa</option>
            </select>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Transaction ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date & Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Items
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Payment Method
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Profit
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredTransactions.map((transaction) => (
                <tr key={transaction.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {transaction.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>
                      <div>{transaction.timestamp.toLocaleDateString()}</div>
                      <div className="text-gray-500">{transaction.timestamp.toLocaleTimeString()}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <div className="max-w-xs">
                      {transaction.items.slice(0, 2).map((item, index) => (
                        <div key={index} className="flex items-center mb-1">
                          {item.product.image && (
                            <img 
                              src={item.product.image} 
                              alt={item.product.name}
                              className="w-6 h-6 object-cover rounded mr-2"
                              onError={(e) => {
                                console.log('Image failed to load:', item.product.image);
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          )}
                          <span className="truncate">
                            {item.quantity}x {item.product.name}
                          </span>
                        </div>
                      ))}
                      {transaction.items.length > 2 && (
                        <div className="text-gray-500 text-xs">
                          +{transaction.items.length - 2} more items
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${getPaymentMethodColor(transaction.paymentMethod)}`}>
                      {transaction.paymentMethod}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {formatCurrency(transaction.total)}
                    {transaction.totalDiscount && transaction.totalDiscount > 0 && (
                      <div className="text-xs text-green-600">
                        Discount: -{formatCurrency(transaction.totalDiscount)}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm">
                      <div className="font-medium text-green-600">
                        {formatCurrency(transaction.grossProfit || 0)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {transaction.total > 0 ? (((transaction.grossProfit || 0) / transaction.total) * 100).toFixed(1) : 0}% margin
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => setSelectedTransaction(transaction)}
                      className="text-blue-600 hover:text-blue-900 flex items-center"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredTransactions.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No transactions found matching your criteria.</p>
          </div>
        )}
      </div>

      {/* Transaction Detail Modal */}
      {selectedTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full mx-4 max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Transaction Details</h3>
              <button
                onClick={() => setSelectedTransaction(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>

            <div className="space-y-6">
              {/* Transaction Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Transaction ID</label>
                  <p className="text-gray-900">{selectedTransaction.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Date & Time</label>
                  <p className="text-gray-900">
                    {selectedTransaction.timestamp.toLocaleDateString()} {selectedTransaction.timestamp.toLocaleTimeString()}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Payment Method</label>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${getPaymentMethodColor(selectedTransaction.paymentMethod)}`}>
                    {selectedTransaction.paymentMethod}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Total Amount</label>
                  <p className="text-lg font-bold text-gray-900">{formatCurrency(selectedTransaction.total)}</p>
                  {selectedTransaction.totalDiscount && selectedTransaction.totalDiscount > 0 && (
                    <p className="text-sm text-green-600">
                      Total Discount Applied: -{formatCurrency(selectedTransaction.totalDiscount)}
                    </p>
                  )}
                </div>
              </div>

              {/* Items */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-3">Items Purchased</h4>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {selectedTransaction.items.map((item, index) => (
                        <tr key={index}>
                          <td className="px-4 py-2">
                            <div className="flex items-center">
                              {item.product.image && (
                                <img 
                                  src={item.product.image} 
                                  alt={item.product.name}
                                  className="w-8 h-8 object-cover rounded mr-2"
                                />
                              )}
                              <div>
                              <div className="text-sm font-medium text-gray-900">{item.product.name}</div>
                              <div className="text-sm text-gray-500">{item.product.brand} • {item.product.size}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900">{item.quantity}</td>
                          <td className="px-4 py-2 text-sm text-gray-900">{formatCurrency(item.product.price)}</td>
                          <td className="px-4 py-2 text-sm font-medium text-gray-900">
                            {formatCurrency(item.product.price * item.quantity)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Summary */}
              <div className="border-t border-gray-200 pt-4">
                <div className="space-y-2">
                  {selectedTransaction.totalDiscount && selectedTransaction.totalDiscount > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Total Discount:</span>
                      <span>-{formatCurrency(selectedTransaction.totalDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="text-gray-900">{formatCurrency(selectedTransaction.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Cost:</span>
                    <span className="text-red-600">{formatCurrency(selectedTransaction.totalCost || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">VAT (16%):</span>
                    <span className="text-gray-900">{formatCurrency(selectedTransaction.tax)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t border-gray-200 pt-2">
                    <span>Total:</span>
                    <span>{formatCurrency(selectedTransaction.total)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold text-green-600">
                    <span>Gross Profit:</span>
                    <span>{formatCurrency(selectedTransaction.grossProfit || 0)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Profit Margin:</span>
                    <span>
                      {selectedTransaction.total > 0 ? (((selectedTransaction.grossProfit || 0) / selectedTransaction.total) * 100).toFixed(1) : 0}%
                    </span>
                  </div>
                  
                  {/* VAT Breakdown */}
                  <div className="border-t border-gray-200 pt-2 mt-2">
                    <h5 className="text-sm font-medium text-gray-700 mb-2">VAT Breakdown:</h5>
                    {selectedTransaction.items.map((item, index) => (
                      <div key={index} className="flex justify-between text-xs text-gray-600">
                        <span>{item.product.name} ({item.product.vatPercentage}%):</span>
                        <span>{formatCurrency((item.product.price * item.quantity) * (item.product.vatPercentage / 100))}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}