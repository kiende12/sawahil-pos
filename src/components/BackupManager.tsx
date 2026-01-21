import React, { useState, useRef } from 'react';
import { Download, Upload, Trash2, RefreshCw, Save, AlertTriangle } from 'lucide-react';
import { BackupService, BackupData } from '../utils/backup';
import { Transaction, Product, User, RestockOrder } from '../types';

interface BackupManagerProps {
  transactions: Transaction[];
  products: Product[];
  users: User[];
  restockOrders: RestockOrder[];
  suppliers: Supplier[];
}

export default function BackupManager({ 
  transactions, 
  products, 
  users, 
  restockOrders,
  suppliers
}: BackupManagerProps) {
  const [backups, setBackups] = useState<BackupData[]>(BackupService.getBackups());
  const [isCreating, setIsCreating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreateBackup = async () => {
    setIsCreating(true);
    try {
      BackupService.createBackup({
        transactions,
        products,
        users,
        restockOrders,
        suppliers,
        settings: {}
      });
      setBackups(BackupService.getBackups());
      alert('Backup created successfully!');
    } catch (error) {
      alert('Failed to create backup. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleExportBackup = (backup: BackupData) => {
    try {
      BackupService.exportBackup(backup);
    } catch (error) {
      alert('Failed to export backup. Please try again.');
    }
  };

  const handleImportBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const backup = await BackupService.importBackup(file);
      
      if (confirm('This will restore all data from the backup. Are you sure you want to continue?')) {
        BackupService.restoreBackup(backup);
      }
    } catch (error) {
      alert('Failed to import backup. Please check the file format.');
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRestoreBackup = (backup: BackupData) => {
    if (confirm('This will replace all current data with the backup data. Are you sure?')) {
      try {
        BackupService.restoreBackup(backup);
      } catch (error) {
        alert('Failed to restore backup. Please try again.');
      }
    }
  };

  const handleDeleteBackup = (backup: BackupData) => {
    if (confirm('Are you sure you want to delete this backup?')) {
      try {
        BackupService.deleteBackup(backup.timestamp);
        setBackups(BackupService.getBackups());
        alert('Backup deleted successfully!');
      } catch (error) {
        alert('Failed to delete backup. Please try again.');
      }
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-800">Backup Management</h3>
        <div className="flex space-x-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleImportBackup}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <Upload className="w-4 h-4 mr-2" />
            Import
          </button>
          <button
            onClick={handleCreateBackup}
            disabled={isCreating}
            className="bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center"
          >
            {isCreating ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            {isCreating ? 'Creating...' : 'Create Backup'}
          </button>
        </div>
      </div>

      {backups.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <Save className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>No backups found. Create your first backup to get started.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {backups.map((backup, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-gray-800">
                    Backup {index + 1}
                  </h4>
                  <p className="text-sm text-gray-600">
                    Created: {backup.timestamp.toLocaleString()}
                  </p>
                  <div className="flex space-x-4 text-xs text-gray-500 mt-1">
                    <span>{backup.transactions.length} transactions</span>
                    <span>{backup.products.length} products</span>
                    <span>{backup.users.length} users</span>
                    <span>{backup.restockOrders.length} orders</span>
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleExportBackup(backup)}
                    className="text-blue-600 hover:text-blue-800 p-2"
                    title="Export Backup"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleRestoreBackup(backup)}
                    className="text-emerald-600 hover:text-emerald-800 p-2"
                    title="Restore Backup"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteBackup(backup)}
                    className="text-red-600 hover:text-red-800 p-2"
                    title="Delete Backup"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
        <div className="flex items-start">
          <AlertTriangle className="w-5 h-5 text-amber-600 mr-2 mt-0.5" />
          <div className="text-sm text-amber-800">
            <p className="font-medium mb-1">Important Notes:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Backups are stored locally in your browser</li>
              <li>Export backups regularly to prevent data loss</li>
              <li>Restoring a backup will replace all current data</li>
              <li>Maximum of 10 automatic backups are kept</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}