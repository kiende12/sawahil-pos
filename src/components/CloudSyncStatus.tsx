import React, { useState, useEffect } from 'react';
import { Cloud, CloudOff, Download, Upload, RefreshCw } from 'lucide-react';
import { CloudSyncService } from '../utils/cloudSync';
import { ExcelExportService } from '../utils/excelExport';
import { Transaction, Product, RestockOrder } from '../types';
import { SupabaseService } from '../services/supabaseService';

interface CloudSyncStatusProps {
  transactions: Transaction[];
  products: Product[];
  restockOrders: RestockOrder[];
  suppliers: Supplier[];
  onDataSync?: (data: any) => void;
}

export default function CloudSyncStatus({ 
  transactions, 
  products, 
  restockOrders, 
  suppliers,
  onDataSync 
}: CloudSyncStatusProps) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const cloudSync = CloudSyncService.getInstance();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Get last sync time
    setLastSync(cloudSync.getLastSyncTime());

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleSyncToCloud = async () => {
    setIsSyncing(true);
    try {
      const syncData = {
        transactions,
        products,
        restockOrders,
        lastSync: new Date()
      };
      
      const success = await cloudSync.syncToCloud(syncData);
      if (success) {
        setLastSync(new Date());
      }
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncFromCloud = async () => {
    setIsSyncing(true);
    try {
      // Load fresh data from Supabase
      const freshTransactions = await SupabaseService.getTransactions();
      const freshProducts = await SupabaseService.getProducts();
      const freshSuppliers = await SupabaseService.getSuppliers();
      const freshRestockOrders = await SupabaseService.getRestockOrders();
      
      const data = {
        transactions: freshTransactions,
        products: freshProducts,
        restockOrders: freshRestockOrders,
        suppliers: freshSuppliers,
        lastSync: new Date()
      };
      
      if (onDataSync) {
        onDataSync(data);
      }
      setLastSync(new Date());
      
      alert(`Successfully synced ${freshTransactions.length} transactions, ${freshProducts.length} products, ${freshSuppliers.length} suppliers, and ${freshRestockOrders.length} restock orders from cloud.`);
    } catch (error) {
      console.error('Sync failed:', error);
      alert('Failed to sync from cloud. Please try again.');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          {isOnline ? (
            <Cloud className="w-6 h-6 text-blue-600 mr-2" />
          ) : (
            <CloudOff className="w-6 h-6 text-gray-400 mr-2" />
          )}
          <h3 className="text-lg font-semibold text-gray-800">Data Management</h3>
        </div>
        <div className="flex items-center space-x-2">
          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
            isOnline 
              ? 'bg-green-100 text-green-800' 
              : 'bg-red-100 text-red-800'
          }`}>
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>
      </div>

      {lastSync && (
        <p className="text-sm text-gray-600 mb-4">
          Last sync: {lastSync.toLocaleString()}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Cloud Sync */}
        <div className="space-y-2">
          <h4 className="font-medium text-gray-800">Cloud Sync</h4>
          <div className="space-y-2">
            <button
              onClick={handleSyncToCloud}
              disabled={!isOnline || isSyncing}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {isSyncing ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Upload className="w-4 h-4 mr-2" />
              )}
              {isSyncing ? 'Syncing...' : 'Sync to Cloud'}
            </button>
            <button
              onClick={handleSyncFromCloud}
              disabled={!isOnline || isSyncing}
              className="w-full bg-emerald-600 text-white py-2 px-4 rounded-lg hover:bg-emerald-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Sync from Cloud
            </button>
          </div>
        </div>

        {/* Excel Export */}
        <div className="space-y-2">
          <h4 className="font-medium text-gray-800">Export Data</h4>
          <div className="space-y-2">
            <button
              onClick={() => {
                try {
                  if (transactions.length === 0) {
                    alert('No transactions available to export.');
                    return;
                  }
                  const today = new Date();
                  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                  const endOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
                  
                  const todayTransactions = transactions.filter(t => 
                    t.timestamp >= startOfToday && t.timestamp <= endOfToday
                  );
                  
                  if (todayTransactions.length === 0) {
                    alert('No transactions found for today.');
                    return;
                  }
                  
                  ExcelExportService.exportSalesReport(todayTransactions, startOfToday, endOfToday);
                } catch (error) {
                  console.error('Export failed:', error);
                  alert('Failed to export transactions. Please try again.');
                }
              }}
              className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Today's Sales
            </button>
            <button
              onClick={() => {
                if (products.length === 0) {
                  alert('No products to export.');
                  return;
                }
                try {
                  ExcelExportService.exportProducts(products);
                } catch (error) {
                  console.error('Export failed:', error);
                  alert('Failed to export products. Please try again.');
                }
              }}
              className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Products
            </button>
            <button
              onClick={() => {
                if (restockOrders.length === 0) {
                  alert('No restock orders to export.');
                  return;
                }
                try {
                  ExcelExportService.exportRestockOrders(restockOrders);
                } catch (error) {
                  console.error('Export failed:', error);
                  alert('Failed to export restock orders. Please try again.');
                }
              }}
              className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Restock Orders
            </button>
            <button
              onClick={() => {
                if (suppliers.length === 0) {
                  alert('No suppliers to export.');
                  return;
                }
                try {
                  ExcelExportService.exportSuppliers(suppliers);
                } catch (error) {
                  console.error('Export failed:', error);
                  alert('Failed to export suppliers. Please try again.');
                }
              }}
              className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Suppliers
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-200 pt-4">
        <button
          onClick={() => {
            try {
              if (transactions.length === 0) {
                alert('No transactions available for sales report.');
                return;
              }
              const endDate = new Date();
              const startDate = new Date();
              startDate.setDate(startDate.getDate() - 7); // Last 7 days instead of 30
              
              const recentTransactions = transactions.filter(t => 
                t.timestamp >= startDate && t.timestamp <= endDate
              );
              
              if (recentTransactions.length === 0) {
                alert('No transactions found in the last 7 days.');
                return;
              }
              
              ExcelExportService.exportSalesReport(recentTransactions, startDate, endDate);
            } catch (error) {
              console.error('Export failed:', error);
              alert('Failed to export sales report. Please try again.');
            }
          }}
          className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center"
        >
          <Download className="w-4 h-4 mr-2" />
          Export 7-Day Sales Report
        </button>
      </div>
    </div>
  );
}