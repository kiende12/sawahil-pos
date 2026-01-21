import React, { useState } from 'react';
import { BarChart3, Calendar, Download, TrendingUp, DollarSign, Package, PieChart } from 'lucide-react';
import { Transaction, Product } from '../types';
import { formatCurrency, calculateTotalDiscount, getDiscountedPrice } from '../utils/calculations';
import { ExcelExportService } from '../utils/excelExport';

interface SalesReportsProps {
  transactions: Transaction[];
  products: Product[];
}

export default function SalesReports({ transactions, products }: SalesReportsProps) {
  const [dateRange, setDateRange] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });

  const filteredTransactions = transactions.filter(t => {
    const transactionDate = t.timestamp.toISOString().split('T')[0];
    return transactionDate >= dateRange.startDate && transactionDate <= dateRange.endDate;
  });

  // Calculate metrics
  const totalSales = filteredTransactions.reduce((sum, t) => sum + t.total, 0);
  const totalCosts = filteredTransactions.reduce((sum, t) => sum + (t.totalCost || 0), 0);
  const totalProfit = filteredTransactions.reduce((sum, t) => sum + (t.grossProfit || 0), 0);
  const totalTransactions = filteredTransactions.length;
  const averageTransaction = totalTransactions > 0 ? totalSales / totalTransactions : 0;
  const profitMargin = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0;

  // Product sales analysis
  const productSales: { [key: string]: { product: Product; quantity: number; revenue: number } } = {};
  
  filteredTransactions.forEach(transaction => {
    transaction.items.forEach(item => {
      const itemRevenue = item.discount 
        ? getDiscountedPrice(item.product.price, item.quantity, item.discount)
        : item.product.price * item.quantity;
      const itemDiscount = item.discount 
        ? (item.product.price * item.quantity) - getDiscountedPrice(item.product.price, item.quantity, item.discount)
        : 0;

      if (productSales[item.product.id]) {
        productSales[item.product.id].quantity += item.quantity;
        productSales[item.product.id].revenue += itemRevenue;
        productSales[item.product.id].totalDiscount = (productSales[item.product.id].totalDiscount || 0) + itemDiscount;
      } else {
        productSales[item.product.id] = {
          product: item.product,
          quantity: item.quantity,
          revenue: itemRevenue,
          totalDiscount: itemDiscount
        };
      }
    });
  });

  const topProducts = Object.values(productSales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  // Daily sales breakdown
  const dailySales: { [key: string]: number } = {};
  filteredTransactions.forEach(transaction => {
    const date = transaction.timestamp.toISOString().split('T')[0];
    dailySales[date] = (dailySales[date] || 0) + transaction.total;
  });

  const dailySalesArray = Object.entries(dailySales)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, amount]) => ({ date, amount }));

  // Payment method breakdown
  const paymentMethods: { [key: string]: { count: number; amount: number } } = {};
  filteredTransactions.forEach(transaction => {
    if (paymentMethods[transaction.paymentMethod]) {
      paymentMethods[transaction.paymentMethod].count++;
      paymentMethods[transaction.paymentMethod].amount += transaction.total;
    } else {
      paymentMethods[transaction.paymentMethod] = {
        count: 1,
        amount: transaction.total
      };
    }
  });

  const handleExportReport = () => {
    const startDate = new Date(dateRange.startDate);
    const endDate = new Date(dateRange.endDate);
    
    if (filteredTransactions.length === 0) {
      alert('No transactions found for the selected date range. Please adjust your date range and try again.');
      return;
    }
    
    try {
      ExcelExportService.exportSalesReport(filteredTransactions, startDate, endDate);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export report. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <BarChart3 className="w-6 h-6 text-blue-600 mr-2" />
            <h2 className="text-2xl font-bold text-gray-800">Sales Reports</h2>
          </div>
          <button
            onClick={handleExportReport}
            className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors flex items-center"
          >
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </button>
        </div>

        {/* Date Range Selector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date
            </label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date
            </label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={() => setDateRange({
                startDate: new Date().toISOString().split('T')[0],
                endDate: new Date().toISOString().split('T')[0]
              })}
              className="w-full bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 transition-colors"
            >
              Today
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg p-6 text-white">
            <div className="flex items-center">
              <DollarSign className="w-8 h-8 mr-3" />
              <div>
                <p className="text-emerald-100">Total Sales</p>
                <p className="text-2xl font-bold">{formatCurrency(totalSales)}</p>
                {calculateTotalDiscount(filteredTransactions.flatMap(t => t.items)) > 0 && (
                  <p className="text-emerald-200 text-sm">
                    Discounts: -{formatCurrency(calculateTotalDiscount(filteredTransactions.flatMap(t => t.items)))}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-lg p-6 text-white">
            <div className="flex items-center">
              <Package className="w-8 h-8 mr-3" />
              <div>
                <p className="text-red-100">Total Costs</p>
                <p className="text-2xl font-bold">{formatCurrency(totalCosts)}</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-6 text-white">
            <div className="flex items-center">
              <TrendingUp className="w-8 h-8 mr-3" />
              <div>
                <p className="text-green-100">Gross Profit</p>
                <p className="text-2xl font-bold">{formatCurrency(totalProfit)}</p>
                <p className="text-green-200 text-sm">{profitMargin.toFixed(1)}% margin</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
            <div className="flex items-center">
              <PieChart className="w-8 h-8 mr-3" />
              <div>
                <p className="text-blue-100">Transactions</p>
                <p className="text-2xl font-bold">{totalTransactions}</p>
                <p className="text-blue-200 text-sm">Avg: {formatCurrency(averageTransaction)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Charts and Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Products */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Top Products by Revenue (After Discounts)</h3>
            <div className="space-y-3">
              {topProducts.map((item, index) => (
                <div key={item.product.id} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium mr-3">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-medium text-gray-800 text-sm">{item.product.name}</p>
                      <p className="text-gray-600 text-xs">
                        {item.quantity} units • {formatCurrency(item.revenue - (item.product.costPrice * item.quantity))} profit
                        {item.totalDiscount > 0 && (
                          <span className="text-green-600"> • {formatCurrency(item.totalDiscount)} discount given</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-800">{formatCurrency(item.revenue)}</p>
                    <p className="text-green-600 text-xs">
                      Margin: {(((item.revenue - (item.product.costPrice * item.quantity)) / item.revenue) * 100).toFixed(1)}%
                    </p>
                    {item.totalDiscount > 0 && (
                      <p className="text-orange-600 text-xs">
                        Discount: {formatCurrency(item.totalDiscount)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Methods */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Payment Methods</h3>
            <div className="space-y-3">
              {Object.entries(paymentMethods).map(([method, data]) => (
                <div key={method} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-800 capitalize">{method}</p>
                    <p className="text-gray-600 text-sm">{data.count} transactions</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-800">{formatCurrency(data.amount)}</p>
                    <p className="text-gray-600 text-sm">
                      {((data.amount / totalSales) * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Daily Sales Chart */}
        {dailySalesArray.length > 0 && (
          <div className="mt-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Daily Performance</h3>
            <div className="bg-gray-50 rounded-lg p-6">
              <div className="grid grid-cols-3 gap-4 mb-4 text-center">
                <div>
                  <p className="text-sm text-gray-600">Revenue</p>
                  <div className="w-4 h-4 bg-blue-600 rounded mx-auto"></div>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Cost</p>
                  <div className="w-4 h-4 bg-red-500 rounded mx-auto"></div>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Profit</p>
                  <div className="w-4 h-4 bg-green-500 rounded mx-auto"></div>
                </div>
              </div>
              <div className="space-y-2">
                {dailySalesArray.map(({ date, amount }) => {
                  const dayTransactions = filteredTransactions.filter(t => 
                    t.timestamp.toISOString().split('T')[0] === date
                  );
                  const dayCost = dayTransactions.reduce((sum, t) => sum + (t.totalCost || 0), 0);
                  const dayProfit = dayTransactions.reduce((sum, t) => sum + (t.grossProfit || 0), 0);
                  const maxAmount = Math.max(...dailySalesArray.map(d => d.amount));
                  const revenuePercentage = maxAmount > 0 ? (amount / maxAmount) * 100 : 0;
                  const costPercentage = maxAmount > 0 ? (dayCost / maxAmount) * 100 : 0;
                  const profitPercentage = maxAmount > 0 ? (dayProfit / maxAmount) * 100 : 0;
                  
                  return (
                    <div key={date} className="flex items-center">
                      <div className="w-24 text-sm text-gray-600">
                        {new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                      <div className="flex-1 mx-4">
                        <div className="bg-gray-200 rounded-full h-6 relative">
                          <div
                            className="bg-blue-600 h-6 rounded-full transition-all duration-300"
                            style={{ width: `${revenuePercentage}%` }}
                          ></div>
                          <div
                            className="bg-red-500 h-6 rounded-full absolute top-0 transition-all duration-300"
                            style={{ width: `${costPercentage}%` }}
                          ></div>
                          <div
                            className="bg-green-500 h-6 rounded-full absolute top-0 transition-all duration-300"
                            style={{ width: `${profitPercentage}%` }}
                          ></div>
                        </div>
                      </div>
                      <div className="w-32 text-right text-sm">
                        <div className="font-medium text-gray-800">{formatCurrency(amount)}</div>
                        <div className="text-green-600 text-xs">+{formatCurrency(dayProfit)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}