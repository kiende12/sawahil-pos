import React, { useState } from 'react';
import { Minus, Plus, Trash2, ShoppingCart, Percent, DollarSign, Tag } from 'lucide-react';
import { CartItem } from '../types';
import { formatCurrency, calculateSubtotal, calculateTax, calculateTotal, calculateDiscountedSubtotal, calculateTotalDiscount, getDiscountedPrice } from '../utils/calculations';
import { AuditLogger } from '../utils/auditLogger';

interface ShoppingCartProps {
  items: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onApplyDiscount: (productId: string, discount: { type: 'percentage' | 'fixed'; value: number; reason: string } | null) => void;
  onCheckout: () => void;
  currentUser?: any;
}

export default function ShoppingCartComponent({ items, onUpdateQuantity, onRemoveItem, onApplyDiscount, onCheckout, currentUser }: ShoppingCartProps) {
  const originalSubtotal = calculateSubtotal(items);
  const subtotal = calculateDiscountedSubtotal(items);
  const totalDiscount = calculateTotalDiscount(items);
  const tax = calculateTax(items);
  const total = calculateTotal(subtotal, tax);
  const [auditLogger] = useState(() => AuditLogger.getInstance());

  const handleDiscountClick = (productId: string, currentDiscount?: CartItem['discount']) => {
    const discountType = prompt('Enter discount type (percentage or fixed):', 'percentage');
    if (!discountType || !['percentage', 'fixed'].includes(discountType)) return;
    
    const discountValue = prompt(
      `Enter discount ${discountType === 'percentage' ? 'percentage (0-100)' : 'amount (KSh)'}:`,
      currentDiscount?.value?.toString() || '0'
    );
    if (!discountValue || isNaN(Number(discountValue))) return;
    
    const reason = prompt('Enter discount reason:', currentDiscount?.reason || 'Customer discount');
    if (!reason) return;
    
    const value = Number(discountValue);
    if (value <= 0) {
      onApplyDiscount(productId, null); // Remove discount
      
      // Log discount removal
      if (currentUser && currentDiscount) {
        const item = items.find(i => i.product.id === productId);
        if (item) {
          auditLogger.logAction(
            currentUser,
            'update',
            'transaction',
            `cart_${productId}`,
            item.product.name,
            [{
              field: 'discount',
              fieldLabel: 'Discount',
              oldValue: `${currentDiscount.type === 'percentage' ? currentDiscount.value + '%' : 'KSh ' + currentDiscount.value} (${currentDiscount.reason})`,
              newValue: 'No discount',
              changeType: 'removed'
            }]
          );
        }
      }
      return;
    }
    
    if (discountType === 'percentage' && value > 100) {
      alert('Percentage discount cannot exceed 100%');
      return;
    }
    
    const newDiscount = {
      type: discountType as 'percentage' | 'fixed',
      value,
      reason
    };
    
    onApplyDiscount(productId, newDiscount);
    
    // Log discount application
    if (currentUser) {
      const item = items.find(i => i.product.id === productId);
      if (item) {
        auditLogger.logAction(
          currentUser,
          'update',
          'transaction',
          `cart_${productId}`,
          item.product.name,
          [{
            field: 'discount',
            fieldLabel: 'Discount',
            oldValue: currentDiscount ? `${currentDiscount.type === 'percentage' ? currentDiscount.value + '%' : 'KSh ' + currentDiscount.value} (${currentDiscount.reason})` : 'No discount',
            newValue: `${discountType === 'percentage' ? value + '%' : 'KSh ' + value} (${reason})`,
            changeType: currentDiscount ? 'modified' : 'added'
          }]
        );
      }
    }
  };

  return (
    <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl shadow-lg p-6 border border-slate-200">
      <div className="flex items-center mb-4">
        <ShoppingCart className="w-6 h-6 text-blue-600 mr-2" />
        <h2 className="text-2xl font-bold text-slate-800">Shopping Cart</h2>
        <span className="ml-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white text-sm font-medium px-3 py-1 rounded-full shadow-md">
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="text-center py-8 text-slate-500">
          <ShoppingCart className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>Your cart is empty</p>
        </div>
      ) : (
        <>
          <div className="space-y-3 max-h-80 overflow-y-auto mb-6 pr-2">
            {items.map((item) => (
              <div key={item.product.id} className="border-b border-slate-100 pb-3">
                <div className="flex items-center justify-between mb-2">
                <div className="flex-1">
                  {item.product.image && (
                    <img 
                      src={item.product.image} 
                      alt={item.product.name}
                      className="w-12 h-12 object-cover rounded-lg mb-2 shadow-sm"
                    />
                  )}
                  <h4 className="font-medium text-slate-800 text-sm">{item.product.name}</h4>
                  <p className="text-slate-600 text-xs">{item.product.brand} • {item.product.size}</p>
                  <div className="flex items-center space-x-2">
                    {item.discount ? (
                      <div>
                        <span className="text-slate-400 line-through text-xs">{formatCurrency(item.product.price)}</span>
                        <span className="text-blue-600 font-semibold text-sm ml-2">
                          {formatCurrency(getDiscountedPrice(item.product.price, 1, item.discount))}
                        </span>
                      </div>
                    ) : (
                      <p className="text-blue-600 font-semibold text-sm">{formatCurrency(item.product.price)}</p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => onUpdateQuantity(item.product.id, Math.max(0, item.quantity - 1))}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors touch-manipulation shadow-sm"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  
                  <span className="w-10 text-center font-semibold text-lg">{item.quantity}</span>
                  
                  <button
                    onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                    disabled={item.quantity >= item.product.stock}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors disabled:bg-slate-50 disabled:cursor-not-allowed touch-manipulation shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  
                  <button
                    onClick={() => onRemoveItem(item.product.id)}
                    className="w-8 h-8 rounded-full bg-red-100 hover:bg-red-200 flex items-center justify-center transition-colors ml-2 touch-manipulation shadow-sm"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </button>
                </div>
                </div>
                
                {/* Discount Section */}
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleDiscountClick(item.product.id, item.discount)}
                      className={`text-xs px-2 py-1 rounded-full flex items-center transition-colors ${
                        item.discount 
                          ? 'bg-green-100 text-green-700 hover:bg-green-200 shadow-sm' 
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 shadow-sm'
                      }`}
                    >
                      <Tag className="w-3 h-3 mr-1" />
                      {item.discount ? 'Edit Discount' : 'Add Discount'}
                    </button>
                    {item.discount && (
                      <button
                        onClick={() => onApplyDiscount(item.product.id, null)}
                        className="text-xs text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  
                  {item.discount && (
                    <div className="text-right">
                      <div className="text-xs text-green-600 font-medium">
                        {item.discount.type === 'percentage' 
                          ? `${item.discount.value}% off` 
                          : `${formatCurrency(item.discount.value)} off`
                        }
                      </div>
                      <div className="text-xs text-slate-500">{item.discount.reason}</div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-4">
            <div className="space-y-2">
              {totalDiscount > 0 && (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>Original Subtotal:</span>
                    <span className="line-through">{formatCurrency(originalSubtotal)}</span>
                  </div>
                  <div className="flex justify-between text-green-600">
                    <span>Total Discount:</span>
                    <span>-{formatCurrency(totalDiscount)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>VAT (16%):</span>
                <span>{formatCurrency(tax)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-slate-800 border-t border-slate-200 pt-2">
                <span>Total:</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <button
              onClick={onCheckout}
              className="w-full mt-6 bg-gradient-to-r from-emerald-600 to-green-600 text-white py-3 px-4 rounded-xl hover:from-emerald-700 hover:to-green-700 transition-all duration-200 font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 touch-manipulation"
            >
              Proceed to Checkout
            </button>
          </div>
        </>
      )}
    </div>
  );
}