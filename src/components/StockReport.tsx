import React, { useState } from 'react';
import { Calendar, Package, TrendingUp, TrendingDown, BarChart3, Download } from 'lucide-react';
import { Product, Transaction } from '../types';
import { StockTrackingService } from '../utils/stockTracking';
import { formatCurrency } from '../utils/calculations';
import { ExcelExportService } from '../utils/excelExport';

interface StockReportProps {
  products: Product[];
  transactions: Transaction[];
}

export default function StockReport({ products, transactions }: StockReportProps) {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  const [refreshKey, setRefreshKey] = useState(0);

  const stockService = StockTrackingService.getInstance();

  // Get stock summary for selected date - use refreshKey to force re-render
  const stockSummary = React.useMemo(() => {
    return stockService.getStockSummaryForDate(new Date(selectedDate), products);
  }, [selectedDate, products, refreshKey]);
  
  // Get discount information for the selected date
  const dateTransactions = transactions.filter(t => 
    t.timestamp.toISOString().split('T')[0] === selectedDate
  );
  
  const productDiscounts: { [key: string]: number } = {};
  dateTransactions.forEach(transaction => {
    transaction.items.forEach(item => {
      if (item.discount) {
        const discountAmount = item.discount.type === 'percentage'
          ? (item.product.price * item.quantity * item.discount.value / 100)
          : Math.min(item.discount.value, item.product.price * item.quantity);
        productDiscounts[item.product.id] = (productDiscounts[item.product.id] || 0) + discountAmount;
      }
    });
  });

  // Get product history if a specific product is selected
  const productHistory = selectedProduct 
    ? stockService.getProductStockHistory(
        selectedProduct, 
        new Date(dateRange.startDate), 
        new Date(dateRange.endDate)
      )
    : [];

  const selectedProductData = products.find(p => p.id === selectedProduct);

  // Force refresh of stock data
  const handleRefreshStockData = () => {
    // Re-initialize daily stock tracking to ensure current data
    stockService.initializeDailyStock(products, new Date(selectedDate));
    setRefreshKey(prev => prev + 1);
  };

  // Auto-refresh when products change (e.g., after restock)
  React.useEffect(() => {
    // Only refresh if we have products and the date is today or recent
    if (products.length > 0) {
      const today = new Date().toISOString().split('T')[0];
      const isRecentDate = new Date(selectedDate) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      if (selectedDate === today || isRecentDate) {
        handleRefreshStockData();
      }
    }
  }, [products]);

  // Auto-refresh when selected date changes
  React.useEffect(() => {
    if (products.length > 0) {
      handleRefreshStockData();
    }
  }, [selectedDate]);
  const exportStockReport = () => {
    const date = new Date(selectedDate);
    
    if (stockSummary.length === 0) {
      alert('No stock data available for the selected date.');
      return;
    }
    
    try {
      // Calculate totals for summary
      const totalOpeningStock = stockSummary.reduce((sum, item) => sum + item.openingStock, 0);
      const totalClosingStock = stockSummary.reduce((sum, item) => sum + item.closingStock, 0);
      const totalSales = stockSummary.reduce((sum, item) => sum + item.totalSales, 0);
      const totalRestocks = stockSummary.reduce((sum, item) => sum + item.totalRestocks, 0);
      const totalValue = stockSummary.reduce((sum, item) => {
        const product = products.find(p => p.id === item.productId);
        return sum + ((product?.price || 0) * item.closingStock);
      }, 0);
      const totalCostValue = stockSummary.reduce((sum, item) => {
        const product = products.find(p => p.id === item.productId);
        return sum + ((product?.costPrice || 0) * item.closingStock);
      }, 0);

      const reportData = [
        ['SAWAHIL POS - STOCK REPORT'],
        ['Report Date', date.toLocaleDateString()],
        ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
        ['Total Products Tracked', stockSummary.length.toString()],
        [''],
        
        // Summary Section
        ['STOCK SUMMARY'],
        ['Metric', 'Value'],
        ['Total Opening Stock Units', totalOpeningStock.toString()],
        ['Total Closing Stock Units', totalClosingStock.toString()],
        ['Total Units Sold', totalSales.toString()],
        ['Total Units Restocked', totalRestocks.toString()],
        ['Current Stock Value (KSh)', totalValue.toFixed(2)],
        ['Current Stock Cost Value (KSh)', totalCostValue.toFixed(2)],
        ['Potential Profit from Stock (KSh)', (totalValue - totalCostValue).toFixed(2)],
        [''],
        
        // Detailed Stock Report
        ['DETAILED STOCK REPORT'],
        ['Product Name', 'Size', 'Brand', 'Category', 'SKU', 'Opening Stock', 'Closing Stock', 'Total Sales', 'Total Restocks', 'Net Movement', 'Unit Price (KSh)', 'Stock Value (KSh)', 'Stock Status'],
        ...stockSummary.map(item => {
          const product = products.find(p => p.id === item.productId);
          const stockValue = (product?.price || 0) * item.closingStock;
          let stockStatus = 'In Stock';
          
          if (item.closingStock === 0) {
            stockStatus = 'Out of Stock';
          } else if (product && item.closingStock <= product.minStock) {
            stockStatus = 'Low Stock';
          }
          
          return [
            item.productName,
            product?.size || 'N/A',
            product?.brand || 'N/A',
            product?.category || 'N/A',
            product?.sku || 'N/A',
            item.openingStock.toString(),
            item.closingStock.toString(),
            item.totalSales.toString(),
            item.totalRestocks.toString(),
            item.netMovement.toString(),
            (product?.price || 0).toFixed(2),
            stockValue.toFixed(2),
            stockStatus
          ];
        }),
        [''],
        
        // Stock Status Summary
        ['STOCK STATUS SUMMARY'],
        ['Status', 'Product Count', 'Total Value (KSh)'],
        ...(() => {
          const statusSummary = stockSummary.reduce((acc, item) => {
            const product = products.find(p => p.id === item.productId);
            let status = 'In Stock';
            
            if (item.closingStock === 0) {
              status = 'Out of Stock';
            } else if (product && item.closingStock <= product.minStock) {
              status = 'Low Stock';
            }
            
            if (!acc[status]) {
              acc[status] = { count: 0, value: 0 };
            }
            
            acc[status].count++;
            acc[status].value += (product?.price || 0) * item.closingStock;
            
            return acc;
          }, {} as Record<string, { count: number; value: number }>);
          
          return Object.entries(statusSummary).map(([status, data]) => [
            status,
            data.count.toString(),
            data.value.toFixed(2)
          ]);
        })()
      ];

      // Use ExcelExportService for consistent formatting
      ExcelExportService.downloadExcel(reportData, `stock_report_${selectedDate}`);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export stock report. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <BarChart3 className="w-6 h-6 text-blue-600 mr-2" />
            <h2 className="text-2xl font-bold text-gray-800">Stock Reports</h2>
          </div>
          <button
            onClick={exportStockReport}
            className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors flex items-center"
          >
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </button>
        </div>

        {/* Date Selection */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Date for Daily Report
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Product for History
            </label>
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select Product</option>
              {products.map(product => (
                <option key={product.id} value={product.id}>
                  {product.name} - {product.brand}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <div className="flex space-x-2 w-full">
              <button
                onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
                className="flex-1 bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 transition-colors"
              >
                Today
              </button>
              <button
                onClick={handleRefreshStockData}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Daily Stock Summary */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">
              Daily Stock Summary - {new Date(selectedDate).toLocaleDateString()}
            </h3>
            <div className="text-sm text-gray-600">
              {stockSummary.length} products tracked
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Opening Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Closing Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Sales
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Restocks
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Net Movement
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Stock Value
                  </th>
                   <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                     Current Stock
                   </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stockSummary.map((item) => {
                  const product = products.find(p => p.id === item.productId);
                  const stockValue = product ? product.price * item.closingStock : 0;
                   const currentStock = product ? product.stock : 0;
                  
                  return (
                    <tr key={item.productId}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">{item.productName}</div>
                          <div className="text-sm text-gray-500">{product?.brand} • {product?.size}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {item.openingStock}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex items-center">
                          {item.closingStock}
                          {product && item.closingStock <= product.minStock && (
                            <Package className="w-4 h-4 text-amber-500 ml-2" />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                        -{item.totalSales}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">
                        +{item.totalRestocks}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex items-center">
                          {item.netMovement > 0 ? (
                            <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
                          ) : item.netMovement < 0 ? (
                            <TrendingDown className="w-4 h-4 text-red-500 mr-1" />
                          ) : null}
                          <span className={
                            item.netMovement > 0 ? 'text-green-600' : 
                            item.netMovement < 0 ? 'text-red-600' : 'text-gray-600'
                          }>
                            {item.netMovement > 0 ? '+' : ''}{item.netMovement}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(stockValue)}
                      </td>
                       <td className="px-6 py-4 whitespace-nowrap text-sm">
                         <div className="flex items-center">
                           <span className={`font-medium ${
                             currentStock <= (product?.minStock || 0) ? 'text-amber-600' : 'text-gray-900'
                           }`}>
                             {currentStock}
                           </span>
                           {product && currentStock <= product.minStock && (
                             <Package className="w-4 h-4 text-amber-500 ml-2" />
                           )}
                         </div>
                         <div className="text-xs text-gray-500">
                           {currentStock !== item.closingStock && (
                             <span className="text-blue-600">
                               Updated: {currentStock > item.closingStock ? '+' : ''}{currentStock - item.closingStock}
                             </span>
                           )}
                         </div>
                       </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          {stockSummary.length === 0 && (
            <div className="text-center py-8 text-gray-500 border border-gray-200 rounded-lg">
              <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No stock data available for {new Date(selectedDate).toLocaleDateString()}</p>
              <button
                onClick={handleRefreshStockData}
                className="mt-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Initialize Stock Data
              </button>
            </div>
          )}
        </div>

        {/* Product History */}
        {selectedProduct && selectedProductData && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">
                Stock History - {selectedProductData.name}
              </h3>
              <div className="flex space-x-4">
                <div>
                  <label className="block text-xs text-gray-500">From</label>
                  <input
                    type="date"
                    value={dateRange.startDate}
                    onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                    className="px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500">To</label>
                  <input
                    type="date"
                    value={dateRange.endDate}
                    onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                    className="px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Opening Stock
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Closing Stock
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Movements
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Net Change
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Discounts Given
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {productHistory.map((record) => (
                    <tr key={record.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.date.toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.openingStock}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {record.closingStock}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {record.stockMovements.length} movements
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={
                          record.closingStock - record.openingStock > 0 ? 'text-green-600' : 
                          record.closingStock - record.openingStock < 0 ? 'text-red-600' : 'text-gray-600'
                        }>
                          {record.closingStock - record.openingStock > 0 ? '+' : ''}
                          {record.closingStock - record.openingStock}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {productHistory.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No stock history found for the selected date range.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}