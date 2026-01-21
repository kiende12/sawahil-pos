import React, { useState, useEffect } from 'react';
import { Truck, Plus, Edit, Trash2, Search, Save, X, Package, Calendar, DollarSign, CheckCircle, XCircle } from 'lucide-react';
import { Product, Supplier, RestockOrder, RestockItem } from '../types';
import { formatCurrency } from '../utils/calculations';
import { SupabaseService } from '../services/supabaseService';
import { AuditLogger } from '../utils/auditLogger';

interface RestockManagementProps {
  products: Product[];
  suppliers: Supplier[];
  restockOrders: RestockOrder[];
  onUpdateProducts: (products: Product[]) => void;
  onUpdateSuppliers: (suppliers: Supplier[]) => void;
  onUpdateRestockOrders: (orders: RestockOrder[]) => void;
  currentUser?: any;
}

interface RestockItemForm {
  productId: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

interface RestockOrderForm {
  supplierId: string;
  items: RestockItemForm[];
  expectedDate: string;
  notes: string;
}

export default function RestockManagement({
  products,
  suppliers,
  restockOrders,
  onUpdateProducts,
  onUpdateSuppliers,
  onUpdateRestockOrders,
  currentUser
}: RestockManagementProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'suppliers'>('orders');
  const [searchTerm, setSearchTerm] = useState('');
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [editingOrder, setEditingOrder] = useState<RestockOrder | null>(null);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [auditLogger] = useState(() => AuditLogger.getInstance());

  const [orderForm, setOrderForm] = useState<RestockOrderForm>({
    supplierId: '',
    items: [],
    expectedDate: '',
    notes: ''
  });

  const [currentItem, setCurrentItem] = useState<RestockItemForm>({
    productId: '',
    quantity: 0,
    unitCost: 0,
    totalCost: 0
  });

  const [supplierForm, setSupplierForm] = useState({
    name: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    notes: ''
  });

  // Load data from Supabase on component mount
  useEffect(() => {
    const loadSupabaseData = async () => {
      setIsLoading(true);
      try {
        // Load suppliers and restock orders from Supabase
        const [suppliersData, ordersData] = await Promise.all([
          SupabaseService.getSuppliers(),
          SupabaseService.getRestockOrders()
        ]);
        
        if (suppliersData.length > 0) {
          onUpdateSuppliers(suppliersData);
        }
        
        if (ordersData.length > 0) {
          onUpdateRestockOrders(ordersData);
        }
        
        console.log('Restock data loaded from Supabase:', {
          suppliers: suppliersData.length,
          orders: ordersData.length
        });
      } catch (error) {
        console.error('Failed to load restock data from Supabase:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadSupabaseData();
  }, []);

  // Auto-calculate total cost when quantity or unit cost changes
  useEffect(() => {
    const total = currentItem.quantity * currentItem.unitCost;
    setCurrentItem(prev => ({ ...prev, totalCost: total }));
  }, [currentItem.quantity, currentItem.unitCost]);

  // Auto-populate unit cost when product is selected
  const handleProductSelect = (productId: string) => {
    const selectedProduct = products.find(p => p.id === productId);
    if (selectedProduct) {
      setCurrentItem(prev => ({
        ...prev,
        productId,
        unitCost: selectedProduct.costPrice, // Auto-populate with cost price
        totalCost: prev.quantity * selectedProduct.costPrice
      }));
    }
  };

  const addItemToOrder = () => {
    if (!currentItem.productId || currentItem.quantity <= 0 || currentItem.unitCost <= 0) {
      alert('Please fill in all item details');
      return;
    }

    // Check if product already exists in the order
    const existingItemIndex = orderForm.items.findIndex(item => item.productId === currentItem.productId);
    
    if (existingItemIndex >= 0) {
      // Update existing item
      const updatedItems = [...orderForm.items];
      updatedItems[existingItemIndex] = {
        ...currentItem,
        quantity: updatedItems[existingItemIndex].quantity + currentItem.quantity,
        totalCost: (updatedItems[existingItemIndex].quantity + currentItem.quantity) * currentItem.unitCost
      };
      setOrderForm(prev => ({ ...prev, items: updatedItems }));
    } else {
      // Add new item
      setOrderForm(prev => ({
        ...prev,
        items: [...prev.items, { ...currentItem }]
      }));
    }

    // Reset current item form
    setCurrentItem({
      productId: '',
      quantity: 0,
      unitCost: 0,
      totalCost: 0
    });
  };

  const removeItemFromOrder = (index: number) => {
    setOrderForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!orderForm.supplierId || orderForm.items.length === 0) {
      alert('Please select a supplier and add at least one item');
      return;
    }

    const totalCost = orderForm.items.reduce((sum, item) => sum + item.totalCost, 0);

    const newOrder: RestockOrder = {
      id: editingOrder?.id || `ORDER${Date.now().toString().slice(-6)}`,
      supplierId: orderForm.supplierId,
      items: orderForm.items,
      status: 'pending',
      orderDate: editingOrder?.orderDate || new Date(),
      expectedDate: orderForm.expectedDate ? new Date(orderForm.expectedDate) : undefined,
      totalCost,
      notes: orderForm.notes
    };

    try {
      // Save to Supabase
      await SupabaseService.createRestockOrder(newOrder, undefined);
      
      // Log the audit trail
      if (currentUser) {
        auditLogger.logAction(
          currentUser,
          editingOrder ? 'update' : 'create',
          'restock_order',
          newOrder.id,
          `Order ${newOrder.id}`,
          []
        );
      }
      
      if (editingOrder) {
        const updatedOrders = restockOrders.map(order =>
          order.id === editingOrder.id ? newOrder : order
        );
        onUpdateRestockOrders(updatedOrders);
      } else {
        onUpdateRestockOrders([newOrder, ...restockOrders]);
      }

      resetOrderForm();
      setShowOrderForm(false);
      alert('Restock order saved successfully!');
    } catch (error) {
      console.error('Error saving restock order:', error);
      alert(`Failed to save restock order: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`);
    }
  };

  const handleReceiveOrder = async (orderId: string) => {
    const order = restockOrders.find(o => o.id === orderId);
    if (!order) return;

    if (!confirm('Mark this order as received? This will update product stock levels.')) return;

    try {
      // Update stock levels for each item
      for (const item of order.items) {
        const product = products.find(p => p.id === item.productId);
        if (product) {
          const newStock = product.stock + item.quantity;
          
          // Update in Supabase
          await SupabaseService.updateProductStock(
            product.id,
            item.quantity,
            `Restock - Order ${order.id}`,
            undefined // userId
          );
          
          // Update local product
          const updatedProduct = { ...product, stock: newStock };
          const updatedProducts = products.map(p =>
            p.id === product.id ? updatedProduct : p
          );
          onUpdateProducts(updatedProducts);
        }
      }

      // Update order status
      await SupabaseService.updateRestockOrderStatus(orderId, 'received', new Date());
      
      // Log the audit trail
      if (currentUser) {
        auditLogger.logAction(
          currentUser,
          'update',
          'restock_order',
          orderId,
          `Order ${orderId}`,
          [{
            field: 'status',
            fieldLabel: 'Order Status',
            oldValue: 'pending',
            newValue: 'received',
            changeType: 'modified'
          }]
        );
      }
      
      const updatedOrders = restockOrders.map(order =>
        order.id === orderId
          ? { ...order, status: 'received' as const, receivedDate: new Date() }
          : order
      );
      onUpdateRestockOrders(updatedOrders);

      alert('Order marked as received and stock levels updated!');
    } catch (error) {
      console.error('Error receiving order:', error);
      alert('Failed to process order. Please try again.');
    }
  };

  const handleSubmitSupplier = async (e: React.FormEvent) => {
    e.preventDefault();

    const newSupplier: Supplier = {
      id: editingSupplier?.id || crypto.randomUUID(),
      name: supplierForm.name,
      contactPerson: supplierForm.contactPerson,
      email: supplierForm.email,
      phone: supplierForm.phone,
      address: supplierForm.address,
      products: editingSupplier?.products || [],
      isActive: true,
      createdAt: editingSupplier?.createdAt || new Date(),
      notes: supplierForm.notes
    };

    try {
      if (editingSupplier) {
        await SupabaseService.updateSupplier(editingSupplier.id, newSupplier);
        
        // Log the audit trail
        if (currentUser) {
          const changes = AuditLogger.compareObjects(editingSupplier, newSupplier, {
            name: 'Supplier Name',
            contactPerson: 'Contact Person',
            email: 'Email',
            phone: 'Phone',
            address: 'Address',
            notes: 'Notes'
          });
          
          auditLogger.logAction(
            currentUser,
            'update',
            'supplier',
            editingSupplier.id,
            newSupplier.name,
            changes
          );
        }
        
        const updatedSuppliers = suppliers.map(supplier =>
          supplier.id === editingSupplier.id ? newSupplier : supplier
        );
        onUpdateSuppliers(updatedSuppliers);
      } else {
        // For new suppliers, don't include the ID - let Supabase generate it
        const { id, createdAt, ...supplierWithoutId } = newSupplier;
        const createdSupplier = await SupabaseService.createSupplier(supplierWithoutId);
        
        // Log the audit trail
        if (currentUser) {
          auditLogger.logAction(
            currentUser,
            'create',
            'supplier',
            createdSupplier.id,
            createdSupplier.name,
            []
          );
        }
        
        onUpdateSuppliers([createdSupplier, ...suppliers]);
      }

      resetSupplierForm();
      setShowSupplierForm(false);
      alert('Supplier saved successfully!');
    } catch (error) {
      console.error('Error saving supplier:', error);
      alert(`Failed to save supplier: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`);
    }
  };

  const resetOrderForm = () => {
    setOrderForm({
      supplierId: '',
      items: [],
      expectedDate: '',
      notes: ''
    });
    setCurrentItem({
      productId: '',
      quantity: 0,
      unitCost: 0,
      totalCost: 0
    });
    setEditingOrder(null);
  };

  const resetSupplierForm = () => {
    setSupplierForm({
      name: '',
      contactPerson: '',
      email: '',
      phone: '',
      address: '',
      notes: ''
    });
    setEditingSupplier(null);
  };

  const startEditOrder = (order: RestockOrder) => {
    setOrderForm({
      supplierId: order.supplierId,
      items: order.items,
      expectedDate: order.expectedDate?.toISOString().split('T')[0] || '',
      notes: order.notes || ''
    });
    setEditingOrder(order);
    setShowOrderForm(true);
  };

  const startEditSupplier = (supplier: Supplier) => {
    setSupplierForm({
      name: supplier.name,
      contactPerson: supplier.contactPerson,
      email: supplier.email,
      phone: supplier.phone,
      address: supplier.address,
      notes: supplier.notes || ''
    });
    setEditingSupplier(supplier);
    setShowSupplierForm(true);
  };

  const filteredOrders = restockOrders.filter(order => {
    const supplier = suppliers.find(s => s.id === order.supplierId);
    return supplier?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           order.id.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const filteredSuppliers = suppliers.filter(supplier =>
    supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'ordered': return 'bg-blue-100 text-blue-800';
      case 'received': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getProductDisplayName = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product ? `${product.name} - ${product.size}` : 'Unknown Product';
  };

  const getProductDetails = (productId: string) => {
    return products.find(p => p.id === productId);
  };

  const orderTotalCost = orderForm.items.reduce((sum, item) => sum + item.totalCost, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <Truck className="w-6 h-6 text-blue-600 mr-2" />
            <h2 className="text-2xl font-bold text-gray-800">Restock Management</h2>
            {isLoading && (
              <div className="ml-4 flex items-center text-sm text-gray-600">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                Loading...
              </div>
            )}
          </div>
          <div className="flex space-x-3">
            {activeTab === 'orders' ? (
              <button
                onClick={() => setShowOrderForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Order
              </button>
            ) : (
              <button
                onClick={() => setShowSupplierForm(true)}
                className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors flex items-center"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Supplier
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 mb-6">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'orders'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            Restock Orders
          </button>
          <button
            onClick={() => setActiveTab('suppliers')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'suppliers'
                ? 'bg-blue-100 text-blue-700'
                : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            Suppliers
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder={activeTab === 'orders' ? 'Search orders...' : 'Search suppliers...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
            inputMode="search"
            autoComplete="off"
          />
        </div>

        {/* Orders Tab */}
        {activeTab === 'orders' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Supplier
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Items
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Cost
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredOrders.map((order) => {
                  const supplier = suppliers.find(s => s.id === order.supplierId);
                  return (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {order.id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {supplier?.name || 'Unknown Supplier'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <div className="max-w-xs">
                          {order.items.slice(0, 2).map((item, index) => {
                            const product = products.find(p => p.id === item.productId);
                            return (
                              <div key={index} className="mb-1">
                                {item.quantity}x {product ? `${product.name} - ${product.size}` : 'Unknown Product'}
                              </div>
                            );
                          })}
                          {order.items.length > 2 && (
                            <div className="text-gray-500 text-xs">
                              +{order.items.length - 2} more items
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatCurrency(order.totalCost)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${getStatusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {order.orderDate.toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          {order.status === 'pending' && (
                            <button
                              onClick={() => handleReceiveOrder(order.id)}
                              className="text-green-600 hover:text-green-900 flex items-center"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Receive
                            </button>
                          )}
                          <button
                            onClick={() => startEditOrder(order)}
                            className="text-blue-600 hover:text-blue-900 flex items-center"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Suppliers Tab */}
        {activeTab === 'suppliers' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Supplier
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Products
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
                {filteredSuppliers.map((supplier) => (
                  <tr key={supplier.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">{supplier.name}</div>
                        <div className="text-sm text-gray-500">{supplier.contactPerson}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{supplier.email}</div>
                      <div className="text-sm text-gray-500">{supplier.phone}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {supplier.products.length} products
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        supplier.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {supplier.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => startEditSupplier(supplier)}
                        className="text-blue-600 hover:text-blue-900 flex items-center"
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Empty States */}
        {activeTab === 'orders' && filteredOrders.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Truck className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No restock orders found.</p>
          </div>
        )}

        {activeTab === 'suppliers' && filteredSuppliers.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No suppliers found.</p>
          </div>
        )}
      </div>

      {/* Create/Edit Order Modal */}
      {showOrderForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-4xl w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {editingOrder ? 'Edit Restock Order' : 'Create Restock Order'}
              </h3>
              <button
                onClick={() => {
                  setShowOrderForm(false);
                  resetOrderForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmitOrder} className="space-y-6">
              {/* Order Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Supplier *
                  </label>
                  <select
                    value={orderForm.supplierId}
                    onChange={(e) => setOrderForm({ ...orderForm, supplierId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select Supplier</option>
                    {suppliers.map(supplier => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Expected Delivery Date
                  </label>
                  <input
                    type="date"
                    value={orderForm.expectedDate}
                    onChange={(e) => setOrderForm({ ...orderForm, expectedDate: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Add Item Section */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-gray-800 mb-4">Add Items</h4>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Product *
                    </label>
                    <select
                      value={currentItem.productId}
                      onChange={(e) => handleProductSelect(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select Product</option>
                      {products.map(product => (
                        <option key={product.id} value={product.id}>
                          {product.name} - {product.size} (Stock: {product.stock})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Quantity *
                    </label>
                    <input
                      type="number"
                      value={currentItem.quantity}
                      onChange={(e) => setCurrentItem({ ...currentItem, quantity: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent keyboard-numeric touch-manipulation"
                      min="1"
                      inputMode="numeric"
                      autoComplete="off"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Unit Cost (KSh) *
                    </label>
                    <input
                      type="number"
                      value={currentItem.unitCost}
                      onChange={(e) => setCurrentItem({ ...currentItem, unitCost: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent keyboard-decimal touch-manipulation"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      autoComplete="off"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Total Cost (KSh)
                    </label>
                    <input
                      type="text"
                      value={formatCurrency(currentItem.totalCost)}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-700"
                    />
                  </div>
                </div>

                {/* Product Details Display */}
                {currentItem.productId && (
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    {(() => {
                      const product = getProductDetails(currentItem.productId);
                      return product ? (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="font-medium text-blue-800">Current Stock:</span>
                            <span className="ml-2 text-blue-700">{product.stock} units</span>
                          </div>
                          <div>
                            <span className="font-medium text-blue-800">Min Stock:</span>
                            <span className="ml-2 text-blue-700">{product.minStock} units</span>
                          </div>
                          <div>
                            <span className="font-medium text-blue-800">Selling Price:</span>
                            <span className="ml-2 text-blue-700">{formatCurrency(product.price)}</span>
                          </div>
                          <div>
                            <span className="font-medium text-blue-800">Potential Profit:</span>
                            <span className="ml-2 text-green-700">
                              {formatCurrency((product.price - currentItem.unitCost) * currentItem.quantity)}
                            </span>
                          </div>
                        </div>
                      ) : null;
                    })()}
                  </div>
                )}

                <button
                  type="button"
                  onClick={addItemToOrder}
                  disabled={!currentItem.productId || currentItem.quantity <= 0 || currentItem.unitCost <= 0}
                  className="mt-4 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Item
                </button>
              </div>

              {/* Order Items List */}
              {orderForm.items.length > 0 && (
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-800 mb-4">Order Items</h4>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Unit Cost</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total Cost</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {orderForm.items.map((item, index) => (
                          <tr key={index}>
                            <td className="px-4 py-2 text-sm text-gray-900">
                              {getProductDisplayName(item.productId)}
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-900">{item.quantity}</td>
                            <td className="px-4 py-2 text-sm text-gray-900">{formatCurrency(item.unitCost)}</td>
                            <td className="px-4 py-2 text-sm font-medium text-gray-900">{formatCurrency(item.totalCost)}</td>
                            <td className="px-4 py-2 text-sm font-medium">
                              <button
                                type="button"
                                onClick={() => removeItemFromOrder(index)}
                                className="text-red-600 hover:text-red-900"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex justify-between items-center text-lg font-bold">
                      <span>Total Order Cost:</span>
                      <span className="text-blue-600">{formatCurrency(orderTotalCost)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={orderForm.notes}
                  onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
                  rows={3}
                  placeholder="Additional notes for this order..."
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowOrderForm(false);
                    resetOrderForm();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!orderForm.supplierId || orderForm.items.length === 0}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editingOrder ? 'Update Order' : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create/Edit Supplier Modal */}
      {showSupplierForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}
              </h3>
              <button
                onClick={() => {
                  setShowSupplierForm(false);
                  resetSupplierForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmitSupplier} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Supplier Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={supplierForm.name}
                    onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
                    autoComplete="organization"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contact Person *
                  </label>
                  <input
                    type="text"
                    required
                    value={supplierForm.contactPerson}
                    onChange={(e) => setSupplierForm({ ...supplierForm, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
                    autoComplete="name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={supplierForm.email}
                    onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
                    inputMode="email"
                    autoComplete="email"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={supplierForm.phone}
                    onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent keyboard-tel touch-manipulation"
                    inputMode="tel"
                    autoComplete="tel"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address *
                </label>
                <textarea
                  required
                  value={supplierForm.address}
                  onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
                  rows={3}
                  autoComplete="street-address"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={supplierForm.notes}
                  onChange={(e) => setSupplierForm({ ...supplierForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
                  rows={3}
                  placeholder="Additional notes about this supplier..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowSupplierForm(false);
                    resetSupplierForm();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editingSupplier ? 'Update Supplier' : 'Add Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}