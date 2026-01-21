import React, { useState, useEffect } from 'react';
import { Search, Package, Barcode } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  size: string;
  sku: string;
  barcode: string;
  price: number;
  cost_price: number;
  stock: number;
  min_stock: number;
  alcohol_content?: number;
  is_restricted: boolean;
  vat_percentage: number;
  image_url?: string;
}

interface ProductSearchProps {
  products: Product[];
  onAddToCart: (product: Product) => void;
  placeholder?: string;
  className?: string;
}

export default function ProductSearch({ 
  products: propProducts,
  onAddToCart,
  placeholder = "Search products by name, brand, or scan barcode...",
  className = ""
}: ProductSearchProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [products, setProducts] = useState<Product[]>(propProducts || []);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (propProducts && propProducts.length > 0) {
      setProducts(propProducts);
    } else {
      loadProducts();
    }
  }, []);

  useEffect(() => {
    if (propProducts) {
      setProducts(propProducts);
    }
  }, [propProducts]);

  useEffect(() => {
    if (searchTerm.trim()) {
      const filtered = products.filter(product =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.barcode.includes(searchTerm) ||
        product.category.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredProducts(filtered);
      setShowResults(true);
    } else {
      setFilteredProducts([]);
      setShowResults(false);
    }
  }, [searchTerm, products]);

  const loadProducts = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setProducts(data || []);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleProductSelect = (product: Product) => {
    onAddToCart(product);
    setSearchTerm('');
    setShowResults(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShowResults(false);
      setSearchTerm('');
    }
  };

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          autoComplete="off"
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-500"></div>
          </div>
        )}
      </div>

      {showResults && filteredProducts.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-96 overflow-y-auto">
          {filteredProducts.slice(0, 10).map((product) => (
            <div
              key={product.id}
              onClick={() => handleProductSelect(product)}
              className="p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Package className="w-4 h-4 text-gray-400" />
                    <h3 className="font-medium text-gray-900">{product.name}</h3>
                    {product.is_restricted && (
                      <span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">
                        18+
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-gray-600">
                    <span className="font-medium">{product.brand}</span> • {product.size}
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <Barcode className="w-3 h-3" />
                      {product.barcode}
                    </div>
                    <span>Stock: {product.stock}</span>
                    <span className={product.stock <= product.min_stock ? 'text-red-600 font-medium' : ''}>
                      {product.stock <= product.min_stock && 'Low Stock'}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-gray-900">
                    KSh {product.price.toFixed(2)}
                  </div>
                  <div className="text-sm text-gray-500">
                    {product.category}
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {filteredProducts.length > 10 && (
            <div className="p-3 text-center text-sm text-gray-500 bg-gray-50">
              Showing first 10 results. Refine your search for more specific results.
            </div>
          )}
        </div>
      )}

      {showResults && filteredProducts.length === 0 && searchTerm.trim() && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-4">
          <div className="text-center text-gray-500">
            <Package className="w-8 h-8 mx-auto mb-2 text-gray-300" />
            <p>No products found for "{searchTerm}"</p>
            <p className="text-sm mt-1">Try searching by name, brand, SKU, or barcode</p>
          </div>
        </div>
      )}
    </div>
  );
}