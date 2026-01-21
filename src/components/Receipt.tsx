import React from 'react';
import { Printer, Download, X } from 'lucide-react';
import { Transaction, User } from '../types';
import { formatCurrency } from '../utils/calculations';
import { getDiscountedPrice, calculateTotalDiscount } from '../utils/calculations';
import { StockTrackingService } from '../utils/stockTracking';
import { calculateTaxForProduct } from '../utils/calculations';

interface ReceiptProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  cashier?: User | null;
  shopSettings?: any;
}

export default function Receipt({ isOpen, onClose, transaction, cashier, shopSettings }: ReceiptProps) {
  if (!isOpen || !transaction) return null;

  const stockService = StockTrackingService.getInstance();
  const transactionDate = transaction.timestamp;
  
  // Get stock information for the transaction date
  const getStockInfo = (productId: string) => {
    const record = stockService.getDailyStockRecord(productId, transactionDate);
    return record ? {
      openingStock: record.openingStock,
      closingStock: record.closingStock
    } : null;
  };
  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // In a real app, this would generate a PDF
    const receiptContent = document.getElementById('receipt-content');
    if (receiptContent) {
      const printWindow = window.open('', '', 'width=800,height=600');
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Receipt - ${transaction.id}</title>
              <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                .header { text-align: center; margin-bottom: 20px; }
                .item { display: flex; justify-content: space-between; margin: 5px 0; }
                .total { border-top: 2px solid #000; margin-top: 10px; padding-top: 10px; }
              </style>
            </head>
            <body>
              ${receiptContent.innerHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4 max-h-screen overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-800">Receipt</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div id="receipt-content" className="mb-6">
          <div className="text-center mb-6">
            <div className="w-20 h-20 mx-auto mb-3 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              {shopSettings?.logo ? (
                <img
                  src={shopSettings.logo}
                  alt="Shop Logo"
                  className="w-full h-full object-contain rounded-lg"
                />
              ) : (
                <span className="text-white font-bold text-2xl">
                  {shopSettings?.shopName ? shopSettings.shopName.substring(0, 2).toUpperCase() : 'KH'}
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-gray-800 mb-1">{shopSettings?.shopName || 'Three Dots POS'}</h2>
            <p className="text-gray-600">{shopSettings?.shopDescription || 'Point of Sale System'}</p>
            {shopSettings?.address && (
              <p className="text-xs text-gray-500">{shopSettings.address}</p>
            )}
            {(shopSettings?.phone || shopSettings?.email) && (
              <div className="text-xs text-gray-500 mt-1">
                {shopSettings.phone && <span>{shopSettings.phone}</span>}
                {shopSettings.phone && shopSettings.email && <span> • </span>}
                {shopSettings.email && <span>{shopSettings.email}</span>}
              </div>
            )}
            <div className="border-t border-gray-300 my-3"></div>
            <p className="text-sm text-gray-500">
              Receipt #: {transaction.id}
            </p>
            <p className="text-sm text-gray-500">
              Date: {transaction.timestamp.toLocaleDateString()} {transaction.timestamp.toLocaleTimeString()}
            </p>
            {cashier && (
              <p className="text-sm text-gray-500">
                Cashier: {cashier.firstName} {cashier.lastName}
              </p>
            )}
          </div>

          <div className="border-t border-b border-gray-200 py-4 mb-4">
            {transaction.items.map((item, index) => (
              <div key={index} className="mb-3">
                <div className="flex justify-between items-center">
                <div className="flex-1">
                  <p className="font-medium text-sm">{item.product.name}</p>
                  <p className="text-xs text-gray-600">{item.product.brand} • {item.product.size}</p>
                  <div className="text-xs text-gray-500">
                    {item.discount ? (
                      <div>
                        <span className="line-through">{formatCurrency(item.product.price)}</span>
                        <span className="ml-1 text-green-600">
                          {formatCurrency(getDiscountedPrice(item.product.price, 1, item.discount))}
                        </span>
                        <span className="ml-1">x {item.quantity}</span>
                        <div className="text-green-600 text-xs">
                          Discount: {item.discount.type === 'percentage' 
                            ? `${item.discount.value}%` 
                            : formatCurrency(item.discount.value)
                          } ({item.discount.reason})
                        </div>
                      </div>
                    ) : (
                      <span>{formatCurrency(item.product.price)} x {item.quantity}</span>
                    )}
                    {item.product.vatPercentage > 0 && (
                      <span className="ml-2 text-gray-400">
                        (VAT: {item.product.vatPercentage}%)
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium">
                    {formatCurrency(getDiscountedPrice(item.product.price, item.quantity, item.discount))}
                  </p>
                  {item.product.vatPercentage > 0 && (
                    <p className="text-xs text-gray-500">
                      VAT: {formatCurrency(calculateTaxForProduct(
                        getDiscountedPrice(item.product.price, item.quantity, item.discount), 
                        1, 
                        item.product.vatPercentage
                      ))}
                    </p>
                  )}
                </div>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            {transaction.totalDiscount && transaction.totalDiscount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Total Discount:</span>
                <span>-{formatCurrency(transaction.totalDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>{formatCurrency(transaction.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Total VAT:</span>
              <span>{formatCurrency(transaction.tax)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold border-t border-gray-200 pt-2">
              <span>Total:</span>
              <span>{formatCurrency(transaction.total)}</span>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-gray-200">
            <p className="text-sm text-gray-600">
              Payment Method: 
              {transaction.paymentDetails?.splitPayments ? (
                <div className="mt-1">
                  {transaction.paymentDetails.splitPayments.map((payment, index) => (
                    <div key={index} className="text-xs">
                      <span className="capitalize font-medium">{payment.method}</span>: {formatCurrency(payment.amount)}
                    </div>
                  ))}
                </div>
              ) : (
                <span className="capitalize font-medium ml-1">{transaction.paymentMethod}</span>
              )}
            </p>
          </div>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500">Thank you for your business!</p>
            {shopSettings?.shopName && shopSettings.shopName.toLowerCase().includes('liquor') && (
              <p className="text-xs text-gray-400 mt-2">
                Please drink responsibly
              </p>
            )}
            <p className="text-xs text-gray-400 mt-1">
              Transaction Date: {transaction.timestamp.toLocaleDateString()}
            </p>
            {shopSettings?.phone && (
              <p className="text-xs text-gray-400 mt-1">
                Contact: {shopSettings.phone}
              </p>
            )}
          </div>
        </div>

        <div className="flex space-x-3">
          <button
            onClick={handlePrint}
            className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors flex items-center justify-center"
          >
            <Printer className="w-4 h-4 mr-2" />
            Print
          </button>
          <button
            onClick={handleDownload}
            className="flex-1 bg-emerald-600 text-white py-2 px-4 rounded-md hover:bg-emerald-700 transition-colors flex items-center justify-center"
          >
            <Download className="w-4 h-4 mr-2" />
            Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}