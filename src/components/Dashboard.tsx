import React from 'react';
import { TrendingUp, TrendingDown, DollarSign, ShoppingBag, Users, AlertTriangle, PieChart } from 'lucide-react';
import { Transaction, Product } from '../types';
import { formatCurrency } from '../utils/calculations';

interface DashboardProps {
  transactions: Transaction[];
  products: Product[];
}

export default function Dashboard({ transactions, products }: DashboardProps) {
  // Use all transactions, not just today's for better cross-device experience
  const allTransactions = transactions || [];
  
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Start of today
  const endOfToday = new Date(today);
  endOfToday.setHours(23, 59, 59, 999); // End of today
  
  const todayTransactions = allTransactions.filter(
    t => t.timestamp >= today && t.timestamp <= endOfToday
  );
  
  // Also show recent activity for better cross-device visibility
  const last7Days = new Date();
  last7Days.setDate(last7Days.getDate() - 7);
  const recentTransactions = allTransactions.filter(
    t => t.timestamp >= last7Days
  );

  const todaySales = todayTransactions.reduce((sum, t) => sum + t.total, 0);
  const todayCosts = todayTransactions.reduce((sum, t) => sum + (t.totalCost || 0), 0);
  const todayProfit = todayTransactions.reduce((sum, t) => sum + (t.grossProfit || 0), 0);
  const todayDiscounts = todayTransactions.reduce((sum, t) => sum + (t.totalDiscount || 0), 0);
  const transactionCount = todayTransactions.length;
  const profitMargin = todaySales > 0 ? (todayProfit / todaySales) * 100 : 0;

  // Calculate top selling products
  const productSales: { [key: string]: { product: Product; quantity: number } } = {};
  
  todayTransactions.forEach(transaction => {
    transaction.items.forEach(item => {
      if (productSales[item.product.id]) {
        productSales[item.product.id].quantity += item.quantity;
      } else {
        productSales[item.product.id] = {
          product: item.product,
          quantity: item.quantity
        };
      }
    });
  });

  const topProducts = Object.values(productSales)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  const lowStockProducts = products.filter(p => p.stock <= p.minStock);
  
  // Add recent activity summary
  const recentSales = recentTransactions.reduce((sum, t) => sum + t.total, 0);
  const recentProfit = recentTransactions.reduce((sum, t) => sum + (t.grossProfit || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
          <div className="text-sm text-gray-600">
            System Status: Online • Total Transactions: {allTransactions.length}
          </div>
        </div>
        
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-6">
          <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl shadow-lg p-6 border border-slate-200">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl shadow-md">
                <DollarSign className="w-6 h-6 text-emerald-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600">Today's Sales</p>
                <p className="text-2xl font-bold text-slate-900">{formatCurrency(todaySales)}</p>
                {todayDiscounts > 0 && (
                  <p className="text-xs text-amber-600">Discounts: -{formatCurrency(todayDiscounts)}</p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl shadow-lg p-6 border border-slate-200">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-md">
                <PieChart className="w-6 h-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600">Today's Costs</p>
                <p className="text-2xl font-bold text-slate-900">{formatCurrency(todayCosts)}</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl shadow-lg p-6 border border-slate-200">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-md">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600">Today's Profit</p>
                <p className="text-2xl font-bold text-slate-900">{formatCurrency(todayProfit)}</p>
                <p className="text-sm text-green-600">{profitMargin.toFixed(1)}% margin</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl shadow-lg p-6 border border-slate-200">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-md">
                <ShoppingBag className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600">Transactions</p>
                <p className="text-2xl font-bold text-slate-900">{transactionCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl shadow-lg p-6 border border-slate-200">
            <div className="flex items-center">
              <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl shadow-md">
                <TrendingDown className="w-6 h-6 text-amber-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-slate-600">Today's Discounts</p>
                <p className="text-2xl font-bold text-slate-900">{formatCurrency(todayDiscounts)}</p>
                {todaySales > 0 && (
                  <p className="text-xs text-amber-600">{((todayDiscounts / todaySales) * 100).toFixed(1)}% of sales</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity Summary */}
        {recentTransactions.length > 0 && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 mb-6 shadow-md">
            <h3 className="text-lg font-semibold text-blue-900 mb-3">Recent Performance (7 Days)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-blue-700 font-medium">Total Sales:</span>
                <span className="ml-2 text-blue-900 font-bold">{formatCurrency(recentSales)}</span>
              </div>
              <div>
                <span className="text-blue-700 font-medium">Total Profit:</span>
                <span className="ml-2 text-blue-900 font-bold">{formatCurrency(recentProfit)}</span>
              </div>
              <div>
                <span className="text-blue-700 font-medium">Transactions:</span>
                <span className="ml-2 text-blue-900 font-bold">{recentTransactions.length}</span>
              </div>
            </div>
          </div>
        )}

        {/* Top Products and Low Stock */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Selling Products */}
          <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl shadow-lg p-6 border border-slate-200">
            <div className="flex items-center mb-4">
              <TrendingUp className="w-5 h-5 text-emerald-600 mr-2" />
              <h3 className="text-lg font-semibold text-slate-800">Top 5 Selling Products Today</h3>
            </div>
            {topProducts.length > 0 ? (
              <div className="space-y-3">
                {topProducts.map((item, index) => (
                  <div key={item.product.id} className="flex items-center justify-between">
                    <div className="flex items-center">
                      <span className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-xl flex items-center justify-center text-sm font-bold mr-3 shadow-md">
                        {index + 1}
                      </span>
                      <div>
                        <p className="font-medium text-slate-800 text-sm">{item.product.name}</p>
                        <p className="text-slate-600 text-xs">{item.product.brand} • {item.product.size}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-800">{item.quantity} sold</p>
                      <p className="text-slate-600 text-sm">{formatCurrency(item.product.price * item.quantity)} revenue</p>
                      <p className="text-green-600 text-xs">
                        {formatCurrency((item.product.price - item.product.costPrice) * item.quantity)} profit
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 text-center py-4">No sales today</p>
            )}
          </div>

          {/* Low Stock Alert */}
          <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl shadow-lg p-6 border border-slate-200">
            <div className="flex items-center mb-4">
              <AlertTriangle className="w-5 h-5 text-amber-600 mr-2" />
              <h3 className="text-lg font-semibold text-slate-800">Low Stock Alert ({lowStockProducts.length})</h3>
            </div>
            {lowStockProducts.length > 0 ? (
              <div className="space-y-3">
                {lowStockProducts.slice(0, 5).map((product) => (
                  <div key={product.id} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-800 text-sm">{product.name}</p>
                      <p className="text-slate-600 text-xs">{product.brand} • {product.size}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-amber-600">{product.stock} left</p>
                      <p className="text-slate-500 text-xs">Min: {product.minStock}</p>
                      <p className="text-green-600 text-xs">
                        {formatCurrency(product.price - product.costPrice)} profit/unit
                      </p>
                    </div>
                  </div>
                ))}
                {lowStockProducts.length > 5 && (
                  <p className="text-sm text-slate-500 text-center pt-2">
                    +{lowStockProducts.length - 5} more items need restocking
                  </p>
                )}
              </div>
            ) : (
              <p className="text-slate-500 text-center py-4">All products are well stocked</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}