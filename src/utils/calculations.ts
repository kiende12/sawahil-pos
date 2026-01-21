export function calculateSubtotal(items: Array<{ product: { price: number }; quantity: number }>): number {
  return items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
}

export function calculateDiscountedSubtotal(items: Array<{ 
  product: { price: number }; 
  quantity: number; 
  discount?: { type: 'percentage' | 'fixed'; value: number; reason: string } 
}>): number {
  return items.reduce((sum, item) => {
    const itemTotal = item.product.price * item.quantity;
    if (item.discount) {
      if (item.discount.type === 'percentage') {
        return sum + (itemTotal * (1 - item.discount.value / 100));
      } else {
        return sum + Math.max(0, itemTotal - item.discount.value);
      }
    }
    return sum + itemTotal;
  }, 0);
}

export function calculateTotalDiscount(items: Array<{ 
  product: { price: number }; 
  quantity: number; 
  discount?: { type: 'percentage' | 'fixed'; value: number; reason: string } 
}>): number {
  return items.reduce((sum, item) => {
    const itemTotal = item.product.price * item.quantity;
    if (item.discount) {
      if (item.discount.type === 'percentage') {
        return sum + (itemTotal * (item.discount.value / 100));
      } else {
        return sum + Math.min(item.discount.value, itemTotal);
      }
    }
    return sum;
  }, 0);
}

export function getDiscountedPrice(price: number, quantity: number, discount?: { 
  type: 'percentage' | 'fixed'; 
  value: number; 
  reason: string 
}): number {
  const itemTotal = price * quantity;
  if (!discount) return itemTotal;
  
  if (discount.type === 'percentage') {
    return itemTotal * (1 - discount.value / 100);
  } else {
    return Math.max(0, itemTotal - discount.value);
  }
}

export function calculateTax(items: Array<{ product: { price: number; vatPercentage: number }; quantity: number }>): number {
  return items.reduce((sum, item) => {
    const itemTotal = item.product.price * item.quantity;
    const itemTax = itemTotal * (item.product.vatPercentage / 100);
    return sum + itemTax;
  }, 0);
}

export function calculateTaxForProduct(price: number, quantity: number, vatPercentage: number): number {
  const itemTotal = price * quantity;
  return itemTotal * (vatPercentage / 100);
}

export function calculateTotal(subtotal: number, tax: number): number {
  return subtotal + tax;
}

export function formatCurrency(amount: number): string {
  return `KSh ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function generateReceiptId(): string {
  return `RCP${Date.now().toString().slice(-6)}`;
}

export function generateTransactionId(): string {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substr(2, 3).toUpperCase();
  return `TXN${timestamp.slice(-6)}${random}`;
}

export function calculateTotalCost(items: Array<{ product: { costPrice: number }; quantity: number }>): number {
  return items.reduce((sum, item) => sum + (item.product.costPrice * item.quantity), 0);
}

export function calculateGrossProfit(subtotal: number, totalCost: number): number {
  return subtotal - totalCost;
}

export function calculateProfitMargin(grossProfit: number, subtotal: number): number {
  return subtotal > 0 ? (grossProfit / subtotal) * 100 : 0;
}

export function calculateMarkup(sellingPrice: number, costPrice: number): number {
  return costPrice > 0 ? ((sellingPrice - costPrice) / costPrice) * 100 : 0;
}