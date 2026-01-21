import { Transaction, Product, RestockOrder, Supplier } from '../types';

export class ExcelExportService {
  static downloadExcel(data: any[][], filename: string): void {
    const csvRows: string[] = [];
    
    data.forEach(row => {
      const csvRow = row.map(cell => {
        if (cell === null || cell === undefined) {
          return '';
        }
        
        const cellStr = String(cell);
        
        if (cellStr.includes(',') || cellStr.includes('\n') || cellStr.includes('"')) {
          return '"' + cellStr.replace(/"/g, '""') + '"';
        }
        
        return cellStr;
      }).join(',');
      
      csvRows.push(csvRow);
    });

    const csvContent = '\uFEFF' + csvRows.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.csv') ? filename : filename + '.csv';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  static exportSalesReport(transactions: Transaction[], startDate: Date, endDate: Date): void {
    const reportData = [
      ['SAWAHIL POS - SALES REPORT'],
      ['Report Period', `${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()}`],
      ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
      [''],
      ['Transaction ID', 'Date', 'Time', 'Cashier', 'Product Name', 'Size', 'Brand', 'Category', 'Quantity', 'Unit Price (KSh)', 'Discount', 'Line Total (KSh)', 'Payment Method', 'Customer Age', 'Transaction Total (KSh)'],
      ...transactions.flatMap(transaction =>
        transaction.items.map(item => [
          transaction.id,
          transaction.timestamp.toLocaleDateString(),
          transaction.timestamp.toLocaleTimeString(),
          transaction.userId || 'Unknown',
          item.product.name,
          item.product.size || 'N/A',
          item.product.brand || 'N/A',
          item.product.category || 'N/A',
          item.quantity.toString(),
          item.product.price.toFixed(2),
          item.discount ? `${item.discount.type === 'percentage' ? item.discount.value + '%' : 'KSh ' + item.discount.value}` : 'None',
          (item.product.price * item.quantity - (item.discount ? (item.discount.type === 'percentage' ? item.product.price * item.quantity * item.discount.value / 100 : Math.min(item.discount.value, item.product.price * item.quantity)) : 0)).toFixed(2),
          transaction.paymentMethod,
          transaction.customerAge?.toString() || 'N/A',
          transaction.total.toFixed(2)
        ])
      )
    ];

    this.downloadExcel(reportData, `sales_report_${startDate.toISOString().split('T')[0]}_to_${endDate.toISOString().split('T')[0]}`);
  }

  static exportProducts(products: Product[]): void {
    const reportData = [
      ['SAWAHIL POS - PRODUCT INVENTORY'],
      ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
      ['Total Products', products.length.toString()],
      [''],
      ['Product Name', 'Size', 'Brand', 'Category', 'SKU', 'Barcode', 'Price (KSh)', 'Cost Price (KSh)', 'Stock', 'Min Stock', 'Alcohol %', 'VAT %', 'Status'],
      ...products.map(product => [
        product.name,
        product.size || 'N/A',
        product.brand,
        product.category,
        product.sku,
        product.barcode,
        product.price.toFixed(2),
        product.costPrice.toFixed(2),
        product.stock.toString(),
        product.minStock.toString(),
        product.alcoholContent?.toFixed(2) || '0.00',
        product.vatPercentage?.toFixed(2) || '16.00',
        product.stock <= product.minStock ? 'Low Stock' : 'In Stock'
      ])
    ];

    this.downloadExcel(reportData, `product_inventory_${new Date().toISOString().split('T')[0]}`);
  }

  static exportRestockOrders(orders: RestockOrder[]): void {
    const reportData = [
      ['SAWAHIL POS - RESTOCK ORDERS'],
      ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
      ['Total Orders', orders.length.toString()],
      [''],
      ['Order ID', 'Supplier', 'Order Date', 'Expected Date', 'Received Date', 'Status', 'Total Cost (KSh)', 'Items Count', 'Notes'],
      ...orders.map(order => [
        order.id,
        order.supplierId || 'N/A',
        order.orderDate.toLocaleDateString(),
        order.expectedDate?.toLocaleDateString() || 'N/A',
        order.receivedDate?.toLocaleDateString() || 'N/A',
        order.status,
        order.totalCost.toFixed(2),
        order.items.length.toString(),
        order.notes || 'N/A'
      ])
    ];

    this.downloadExcel(reportData, `restock_orders_${new Date().toISOString().split('T')[0]}`);
  }

  static exportSuppliers(suppliers: Supplier[]): void {
    const reportData = [
      ['SAWAHIL POS - SUPPLIERS'],
      ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
      ['Total Suppliers', suppliers.length.toString()],
      [''],
      ['Supplier Name', 'Contact Person', 'Email', 'Phone', 'Address', 'Products Count', 'Status', 'Notes'],
      ...suppliers.map(supplier => [
        supplier.name,
        supplier.contactPerson,
        supplier.email,
        supplier.phone,
        supplier.address,
        supplier.products?.length.toString() || '0',
        supplier.isActive ? 'Active' : 'Inactive',
        supplier.notes || 'N/A'
      ])
    ];

    this.downloadExcel(reportData, `suppliers_${new Date().toISOString().split('T')[0]}`);
  }
}