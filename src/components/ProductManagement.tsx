import React, { useState, useRef } from 'react';
import { Package, Plus, Edit, Trash2, Search, Save, X, Upload, Image, AlertTriangle } from 'lucide-react';
import { Product } from '../types';
import { formatCurrency } from '../utils/calculations';
import { ValidationService } from '../utils/validation';
import { SupabaseService } from '../services/supabaseService';
import { AuditLogger } from '../utils/auditLogger';

interface ProductManagementProps {
  products: Product[];
  onUpdateProducts: (products: Product[]) => void;
  currentUser?: any;
}

interface ProductForm {
  name: string;
  brand: string;
  category: string;
  size: string;
  sku: string;
  barcode: string;
  price: number;
  costPrice: number;
  stock: number;
  minStock: number;
  alcoholContent: number;
  isRestricted: boolean;
  vatPercentage: number;
  image?: string;
}

export default function ProductManagement({ products, onUpdateProducts, currentUser }: ProductManagementProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [auditLogger] = useState(() => AuditLogger.getInstance());
  
  const [productForm, setProductForm] = useState<ProductForm>({
    name: '',
    brand: '',
    category: '',
    size: '',
    sku: '',
    barcode: '',
    price: 0,
    costPrice: 0,
    stock: 0,
    minStock: 5,
    alcoholContent: 0,
    isRestricted: false,
    vatPercentage: 16,
    image: ''
  });

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.barcode.includes(searchTerm)
  );

  const handleImageUpload = async (file: File) => {
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      alert('Please upload a valid image file (JPEG, PNG, or WebP)');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image file size must be less than 5MB');
      return;
    }

    setIsUploading(true);
    try {
      // Generate a temporary product ID for new products
      const productId = editingProduct?.id || `temp_${Date.now()}`;
      
      // Upload to Supabase Storage
      try {
        const imageUrl = await SupabaseService.uploadProductImage(file, productId);
        setProductForm(prev => ({ ...prev, image: imageUrl }));
        console.log('Image uploaded successfully:', imageUrl);
      } catch (uploadError) {
        console.error('Upload failed:', uploadError);
        
        // Show error message but don't block the form
        alert(`Image upload failed: ${uploadError instanceof Error ? uploadError.message : 'Unknown error'}. You can save the product without an image and add the image later.`);
      }
    } catch (error) {
      console.error('Image upload failed:', error);
      alert('Failed to process image. You can save the product without an image and add the image later.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    const existingSKUs = products.filter(p => p.id !== editingProduct?.id).map(p => p.sku);
    const existingBarcodes = products.filter(p => p.id !== editingProduct?.id).map(p => p.barcode);
    
    const skuValidation = ValidationService.validateSKU(productForm.sku, existingSKUs);
    const barcodeValidation = ValidationService.validateBarcode(productForm.barcode, existingBarcodes);
    const priceValidation = ValidationService.validatePrice(productForm.price);
    const stockValidation = ValidationService.validateStock(productForm.stock);
    
    if (!skuValidation.isValid) {
      alert(skuValidation.errors.join('\n'));
      return;
    }
    
    if (!barcodeValidation.isValid) {
      alert(barcodeValidation.errors.join('\n'));
      return;
    }
    
    if (!priceValidation.isValid) {
      alert(priceValidation.errors.join('\n'));
      return;
    }
    
    if (!stockValidation.isValid) {
      alert(stockValidation.errors.join('\n'));
      return;
    }

    try {
      if (editingProduct) {
        // Update existing product
        const oldProduct = { ...editingProduct };
        const updatedProduct: Product = {
          ...editingProduct,
          ...productForm,
          id: editingProduct.id
        };
        
        // Update in Supabase first
        await SupabaseService.updateProduct(editingProduct.id, updatedProduct);
        
        // Log the audit trail
        if (currentUser) {
          const changes = AuditLogger.compareObjects(oldProduct, updatedProduct, {
            name: 'Product Name',
            brand: 'Brand',
            category: 'Category',
            size: 'Size',
            sku: 'SKU',
            barcode: 'Barcode',
            price: 'Selling Price',
            costPrice: 'Cost Price',
            stock: 'Stock Level',
            minStock: 'Minimum Stock',
            alcoholContent: 'Alcohol Content',
            isRestricted: 'Age Restricted',
            vatPercentage: 'VAT Percentage',
            image: 'Product Image'
          });
          
          auditLogger.logAction(
            currentUser,
            'update',
            'product',
            updatedProduct.id,
            updatedProduct.name,
            changes
          );
        }
        
        // Update local state
        const updatedProducts = products.map(p =>
          p.id === editingProduct.id ? updatedProduct : p
        );
        onUpdateProducts(updatedProducts);
        
        setEditingProduct(null);
      } else {
        // Create new product
        // Create in Supabase first (let Supabase generate the ID)
        const createdProduct = await SupabaseService.createProduct(productForm);
        
        // Log the audit trail
        if (currentUser) {
          auditLogger.logAction(
            currentUser,
            'create',
            'product',
            createdProduct.id,
            createdProduct.name,
            []
          );
        }
        
        // Update local state
        onUpdateProducts([...products, createdProduct]);
      }

      resetForm();
      setShowAddForm(false);
      alert('Product saved successfully!');
    } catch (error) {
      console.error('Error saving product:', error);
      alert(`Failed to save product: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again.`);
    }
  };

  const handleDelete = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;

    const productToDelete = products.find(p => p.id === productId);
    
    try {
      // Delete from Supabase first
      await SupabaseService.deleteProduct(productId);
      
      // Log the audit trail
      if (currentUser && productToDelete) {
        auditLogger.logAction(
          currentUser,
          'delete',
          'product',
          productToDelete.id,
          productToDelete.name,
          []
        );
      }
      
      // Update local state
      const updatedProducts = products.filter(p => p.id !== productId);
      onUpdateProducts(updatedProducts);
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete product. Please try again.');
    }
  };

  const resetForm = () => {
    setProductForm({
      name: '',
      brand: '',
      category: '',
      size: '',
      sku: '',
      barcode: '',
      price: 0,
      costPrice: 0,
      stock: 0,
      minStock: 5,
      alcoholContent: 0,
      isRestricted: false,
      vatPercentage: 16,
      image: ''
    });
    
    // Reset file input
    const fileInput = document.getElementById('product-image-upload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const handleImportProducts = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const text = await file.text();
      const lines = text.split('\n');
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      
      const importedProducts: Product[] = [];
      const failedImports: string[] = [];
      
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        if (values.length < headers.length || !values[0]) continue;
        
        const productData = {
          name: values[headers.indexOf('name')] || '',
          brand: values[headers.indexOf('brand')] || '',
          category: values[headers.indexOf('category')] || 'Other',
          size: values[headers.indexOf('size')] || '',
          sku: values[headers.indexOf('sku')] || `SKU${Date.now()}${i}`,
          barcode: values[headers.indexOf('barcode')] || `${Date.now()}${i}`,
          price: parseFloat(values[headers.indexOf('price')]) || 0,
          costPrice: parseFloat(values[headers.indexOf('costprice')] || values[headers.indexOf('cost_price')]) || 0,
          stock: parseInt(values[headers.indexOf('stock')]) || 0,
          minStock: parseInt(values[headers.indexOf('minstock')] || values[headers.indexOf('min_stock')]) || 5,
          alcoholContent: parseFloat(values[headers.indexOf('alcoholcontent')] || values[headers.indexOf('alcohol_content')]) || 0,
          isRestricted: (values[headers.indexOf('isrestricted')] || values[headers.indexOf('is_restricted')] || 'true').toLowerCase() === 'true',
          vatPercentage: parseFloat(values[headers.indexOf('vatpercentage')] || values[headers.indexOf('vat_percentage')]) || 16,
          image: values[headers.indexOf('image')] || values[headers.indexOf('image_url')] || ''
        };
        
        // Validate required fields
        if (!productData.name || !productData.brand || !productData.sku || !productData.barcode) {
          failedImports.push(`Row ${i + 1}: Missing required fields (name, brand, sku, or barcode)`);
          continue;
        }

        // Check for duplicate SKU/barcode in existing products
        const existingSKUs = [...products, ...importedProducts].map(p => p.sku);
        const existingBarcodes = [...products, ...importedProducts].map(p => p.barcode);
        
        if (existingSKUs.includes(productData.sku)) {
          failedImports.push(`Row ${i + 1}: SKU "${productData.sku}" already exists`);
          continue;
        }
        
        if (existingBarcodes.includes(productData.barcode)) {
          failedImports.push(`Row ${i + 1}: Barcode "${productData.barcode}" already exists`);
          continue;
        }

        try {
          // Create product in Supabase first - this will generate the proper ID
          const createdProduct = await SupabaseService.createProduct(productData);
          importedProducts.push(createdProduct);
          
          // Log the audit trail for each imported product
          if (currentUser) {
            auditLogger.logAction(
              currentUser,
              'create',
              'product',
              createdProduct.id,
              createdProduct.name,
              [{
                field: 'import',
                fieldLabel: 'Product Import',
                oldValue: null,
                newValue: `Imported from CSV: ${createdProduct.name}`,
                changeType: 'added'
              }]
            );
          }
        } catch (productError) {
          console.error(`Failed to create product from row ${i + 1}:`, productError);
          failedImports.push(`Row ${i + 1}: Failed to save "${productData.name}" - ${productError instanceof Error ? productError.message : 'Unknown error'}`);
        }
      }
      
      if (importedProducts.length === 0) {
        alert(`No products were imported successfully. ${failedImports.length > 0 ? '\n\nErrors:\n' + failedImports.join('\n') : 'Please check the file format.'}`);
        return;
      }
      
      // Update local state with imported products
      const updatedProducts = [...products, ...importedProducts];
      onUpdateProducts(updatedProducts);
      
      // Show import summary
      let message = `Successfully imported ${importedProducts.length} products!`;
      if (failedImports.length > 0) {
        message += `\n\n${failedImports.length} products failed to import:\n${failedImports.slice(0, 5).join('\n')}`;
        if (failedImports.length > 5) {
          message += `\n... and ${failedImports.length - 5} more errors`;
        }
      }
      alert(message);
      
    } catch (error) {
      console.error('Import failed:', error);
      alert(`Failed to import products: ${error instanceof Error ? error.message : 'Unknown error'}. Please check the file format and try again.`);
    } finally {
      setIsUploading(false);
    }
    
    // Reset file input
    const fileInput = event.target;
    if (fileInput) {
      fileInput.value = '';
    }
  };

  const startEdit = (product: Product) => {
    setProductForm({
      name: product.name,
      brand: product.brand,
      category: product.category,
      size: product.size,
      sku: product.sku,
      barcode: product.barcode,
      price: product.price,
      costPrice: product.costPrice,
      stock: product.stock,
      minStock: product.minStock,
      alcoholContent: product.alcoholContent || 0,
      isRestricted: product.isRestricted,
      vatPercentage: product.vatPercentage,
      image: product.image || ''
    });
    setEditingProduct(product);
    setShowAddForm(true);
  };

  const getStockStatus = (product: Product) => {
    if (product.stock === 0) return { text: 'Out of Stock', color: 'bg-red-100 text-red-800' };
    if (product.stock <= product.minStock) return { text: 'Low Stock', color: 'bg-amber-100 text-amber-800' };
    return { text: 'In Stock', color: 'bg-emerald-100 text-emerald-800' };
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Package className="w-6 h-6" />
          Product Management
        </h2>
        <div className="flex space-x-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleImportProducts}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUploading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Importing...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Import Products
              </>
            )}
          </button>
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input
          type="text"
          placeholder="Search products..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
          <h3 className="text-lg font-semibold mb-4">
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Image Upload Section */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Product Image
                </label>
                <div className="space-y-2">
                  {productForm.image ? (
                    <div className="relative">
                      <img
                        src={productForm.image}
                        alt="Product preview"
                        className="w-full h-32 object-cover rounded-lg border border-gray-300"
                      />
                      <button
                        type="button"
                        onClick={() => setProductForm(prev => ({ ...prev, image: '' }))}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <div className="w-full h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
                      <div className="text-center">
                        <Image className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">No image</p>
                      </div>
                    </div>
                  )}
                  
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileSelect}
                    className="hidden"
                    id="product-image-upload"
                  />
                  
                  <button
                    type="button"
                    onClick={() => document.getElementById('product-image-upload')?.click()}
                    disabled={isUploading}
                    className="w-full bg-gray-100 text-gray-700 py-2 px-3 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center text-sm disabled:opacity-50"
                  >
                    {isUploading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Image
                      </>
                    )}
                  </button>
                  
                  <p className="text-xs text-gray-500">
                    JPEG, PNG, WebP • Max 5MB
                  </p>
                </div>
              </div>

              {/* Product Details */}
              <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Brand *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.brand}
                    onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  >
                    <option value="">Select Category</option>
                    <option value="Dry foods">Dry foods</option>
                    <option value="Fresh produce">Fresh produce</option>
                    <option value="Meat & poultry">Meat & poultry</option>
                    <option value="Alcohol">Alcohol</option>
                    <option value="Frozen foods">Frozen foods</option>
                    <option value="Snacks & confectionery">Snacks & confectionery</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Liqueur">Liqueur</option>
                    <option value="Mens clothing">Mens clothing</option>
                    <option value="Womens clothing">Womens clothing</option>
                    <option value="Kids clothing">Kids clothing</option>
                    <option value="Shoes & footwear">Shoes & footwear</option>
                    <option value="Bags& wallets">Bags & wallets</option>
                    <option value="Jewelry & accessories">Jewelry & accessories</option>
                    <option value="Caps & hats">Caps & hats</option>
                    <option value="Underwear & socks">Underwear & socks</option>
                    <option value="Tableware">Tableware</option>
                    <option value="Cutlery">Cutlery</option>
                    <option value="Cookware">Cookware</option>
                    <option value="Kitchen utensils">Kitchen utensils</option>
                    <option value="Food storage & containers">Food storage & containers</option>
                    <option value="Kitchen appliances">Kitchen appliances</option>
                    <option value="Cleaning & utility items">Cleaning & utility items</option>
                    <option value="Home & household">Home & household</option>
                    <option value="Disposable & party items">Disposable & party items</option>
                    <option value="Sets & combos">Sets & combos</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Size *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.size}
                    onChange={(e) => setProductForm({ ...productForm, size: e.target.value })}
                    placeholder="e.g., 750ml, 1L, 6 Pack"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    SKU *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value.toUpperCase() })}
                    placeholder="e.g., JW001"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Barcode *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.barcode}
                    onChange={(e) => setProductForm({ ...productForm, barcode: e.target.value })}
                    placeholder="8-14 digits"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Selling Price (KSh) *
                  </label>
                  <input
                    type="number"
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: parseFloat(e.target.value) || 0 })}
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cost Price (KSh) *
                  </label>
                  <input
                    type="number"
                    required
                    value={productForm.costPrice}
                    onChange={(e) => setProductForm({ ...productForm, costPrice: parseFloat(e.target.value) || 0 })}
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Current Stock *
                  </label>
                  <input
                    type="number"
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: parseInt(e.target.value) || 0 })}
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Minimum Stock Level *
                  </label>
                  <input
                    type="number"
                    required
                    value={productForm.minStock}
                    onChange={(e) => setProductForm({ ...productForm, minStock: parseInt(e.target.value) || 0 })}
                    min="0"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Alcohol Content (%)
                  </label>
                  <input
                    type="number"
                    value={productForm.alcoholContent}
                    onChange={(e) => setProductForm({ ...productForm, alcoholContent: parseFloat(e.target.value) || 0 })}
                    min="0"
                    max="100"
                    step="0.1"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    VAT Percentage (%)
                  </label>
                  <select
                    value={productForm.vatPercentage}
                    onChange={(e) => setProductForm({ ...productForm, vatPercentage: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value={0}>0% (VAT Exempt)</option>
                    <option value={8}>8% (Reduced Rate)</option>
                    <option value={16}>16% (Standard Rate)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Checkboxes */}
            <div className="flex items-center space-x-6">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={productForm.isRestricted}
                  onChange={(e) => setProductForm({ ...productForm, isRestricted: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="ml-2 text-sm text-gray-700">Age Restricted (18+)</span>
              </label>
            </div>

            {/* Profit Calculation Display */}
            {productForm.price > 0 && productForm.costPrice > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-medium text-green-800 mb-2">Profit Analysis</h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-green-600">Profit per Unit:</span>
                    <span className="ml-2 font-bold">{formatCurrency(productForm.price - productForm.costPrice)}</span>
                  </div>
                  <div>
                    <span className="text-green-600">Markup:</span>
                    <span className="ml-2 font-bold">
                      {productForm.costPrice > 0 ? (((productForm.price - productForm.costPrice) / productForm.costPrice) * 100).toFixed(1) : 0}%
                    </span>
                  </div>
                  <div>
                    <span className="text-green-600">Stock Value:</span>
                    <span className="ml-2 font-bold">{formatCurrency(productForm.price * productForm.stock)}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isUploading}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {editingProduct ? 'Update Product' : 'Create Product'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setEditingProduct(null);
                  resetForm();
                }}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Products Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Product
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  SKU/Barcode
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pricing
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Stock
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
              {filteredProducts.map((product) => {
                const stockStatus = getStockStatus(product);
                const profit = product.price - product.costPrice;
                const markup = product.costPrice > 0 ? ((profit / product.costPrice) * 100) : 0;
                
                return (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-12 h-12 object-cover rounded-lg mr-3"
                            onError={(e) => {
                              console.log('Image failed to load:', product.image);
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="w-12 h-12 bg-gray-100 rounded-lg mr-3 flex items-center justify-center">
                            <Package className="w-6 h-6 text-gray-400" />
                          </div>
                        )}
                        <div>
                          <div className="text-sm font-medium text-gray-900">{product.name}</div>
                          <div className="text-sm text-gray-500">{product.brand} • {product.size}</div>
                          <div className="text-sm text-gray-500">{product.category}</div>
                          {product.isRestricted && (
                            <div className="flex items-center text-xs text-amber-600">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Age Restricted
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">SKU: {product.sku}</div>
                      <div className="text-sm text-gray-500">Barcode: {product.barcode}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div>Sell: {formatCurrency(product.price)}</div>
                        <div className="text-gray-500">Cost: {formatCurrency(product.costPrice)}</div>
                        <div className="text-green-600">
                          Profit: {formatCurrency(profit)} ({markup.toFixed(1)}%)
                        </div>
                        <div className="text-xs text-gray-500">VAT: {product.vatPercentage}%</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        <div>Current: {product.stock}</div>
                        <div className="text-gray-500">Min: {product.minStock}</div>
                        <div className="text-blue-600">Value: {formatCurrency(product.price * product.stock)}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${stockStatus.color}`}>
                        {stockStatus.text}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => startEdit(product)}
                          className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredProducts.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No products found matching your search.
          </div>
        )}
      </div>
    </div>
  );
}