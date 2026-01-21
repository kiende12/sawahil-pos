import React, { useState } from 'react';
import { Package, Plus, AlertTriangle } from 'lucide-react';
import { Product } from '../types';
import { formatCurrency } from '../utils/calculations';

interface ProductGridProps {
  products: Product[];
  onAddToCart: (product: Product) => void;
}

export default function ProductGrid({ products, onAddToCart }: ProductGridProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Get unique categories
  const categories = ['all', ...Array.from(new Set(products.map(p => p.category)))];

  // Filter products by category
  const filteredProducts = selectedCategory === 'all' 
    ? products 
    : products.filter(p => p.category === selectedCategory);

  // Sort products by name
  const sortedProducts = filteredProducts.sort((a, b) => a.name.localeCompare(b.name));

  const getStockStatus = (product: Product) => {
    if (product.stock === 0) return { text: 'Out of Stock', color: 'text-red-600', bgColor: 'bg-red-100' };
    if (product.stock <= product.minStock) return { text: 'Low Stock', color: 'text-amber-600', bgColor: 'bg-amber-100' };
    return { text: 'In Stock', color: 'text-green-600', bgColor: 'bg-green-100' };
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-800 flex items-center">
          <Package className="w-6 h-6 mr-2 text-blue-600" />
          Browse Products
        </h3>
        <div className="text-sm text-gray-600">
          {filteredProducts.length} of {products.length} products
        </div>
      </div>

      {/* Category Filter */}
      <div className="mb-6">
        <div className="flex flex-wrap gap-2">
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedCategory === category
                  ? 'bg-blue-100 text-blue-700 border border-blue-300'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
              }`}
            >
              {category === 'all' ? 'All Categories' : category}
              {category !== 'all' && (
                <span className="ml-2 text-xs bg-white/50 px-2 py-1 rounded-full">
                  {products.filter(p => p.category === category).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-h-96 overflow-y-auto">
        {sortedProducts.map((product) => {
          const stockStatus = getStockStatus(product);
          const isOutOfStock = product.stock === 0;
          
          return (
            <div
              key={product.id}
              className={`border border-gray-200 rounded-lg p-4 transition-all duration-200 hover:shadow-md ${
                isOutOfStock ? 'opacity-60' : 'hover:border-blue-300'
              }`}
            >
              {/* Product Image */}
              <div className="relative mb-3">
                {product.image ? (
                  <img 
                    src={product.image} 
                    alt={product.name}
                    className="w-full h-24 object-cover rounded-lg"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-full h-24 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Package className="w-8 h-8 text-gray-400" />
                  </div>
                )}
                
                {/* Age Restriction Badge */}
                {product.isRestricted && (
                  <div className="absolute top-1 right-1 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-bold">
                    18+
                  </div>
                )}
              </div>

              {/* Product Info */}
              <div className="space-y-2">
                <h4 className="font-semibold text-gray-800 text-sm leading-tight line-clamp-2">
                  {product.name}
                </h4>
                <p className="text-gray-600 text-xs">
                  {product.brand} • {product.size}
                </p>
                
                {/* Price and Stock */}
                <div className="flex items-center justify-between">
                  <div className="text-blue-600 font-bold text-lg">
                    {formatCurrency(product.price)}
                  </div>
                  <div className="text-right">
                    <div className={`text-xs font-medium ${stockStatus.color}`}>
                      {product.stock} in stock
                    </div>
                    <div className={`text-xs px-2 py-1 rounded-full ${stockStatus.bgColor} ${stockStatus.color}`}>
                      {stockStatus.text}
                    </div>
                  </div>
                </div>

                {/* Profit Margin */}
                <div className="text-xs text-gray-500">
                  Profit: {formatCurrency(product.price - product.costPrice)} 
                  ({product.price > 0 ? (((product.price - product.costPrice) / product.price) * 100).toFixed(1) : 0}%)
                </div>

                {/* Add to Cart Button */}
                <button
                  onClick={() => onAddToCart(product)}
                  disabled={isOutOfStock}
                  className={`w-full py-2 px-3 rounded-lg font-medium transition-all duration-200 flex items-center justify-center ${
                    isOutOfStock
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md transform hover:scale-105 active:scale-95'
                  }`}
                >
                  {isOutOfStock ? (
                    <>
                      <AlertTriangle className="w-4 h-4 mr-2" />
                      Out of Stock
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2" />
                      Add to Cart
                    </>
                  )}
                </button>

                {/* Low Stock Warning */}
                {product.stock > 0 && product.stock <= product.minStock && (
                  <div className="flex items-center text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    Low Stock Alert
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredProducts.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <Package className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <h4 className="text-lg font-medium mb-2">No Products Found</h4>
          <p className="text-sm">
            {selectedCategory === 'all' 
              ? 'No products available in inventory'
              : `No products found in ${selectedCategory} category`
            }
          </p>
          {selectedCategory !== 'all' && (
            <button
              onClick={() => setSelectedCategory('all')}
              className="mt-3 text-blue-600 hover:text-blue-800 text-sm"
            >
              View All Categories
            </button>
          )}
        </div>
      )}

      {/* Quick Stats */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-lg font-bold text-gray-800">{products.length}</div>
            <div className="text-xs text-gray-600">Total Products</div>
          </div>
          <div>
            <div className="text-lg font-bold text-green-600">
              {products.filter(p => p.stock > p.minStock).length}
            </div>
            <div className="text-xs text-gray-600">In Stock</div>
          </div>
          <div>
            <div className="text-lg font-bold text-amber-600">
              {products.filter(p => p.stock <= p.minStock && p.stock > 0).length}
            </div>
            <div className="text-xs text-gray-600">Low Stock</div>
          </div>
        </div>
      </div>
    </div>
  );
}