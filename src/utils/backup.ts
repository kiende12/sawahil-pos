import { Transaction, Product, User, RestockOrder } from '../types';

export interface BackupData {
  version: string;
  timestamp: Date;
  transactions: Transaction[];
  products: Product[];
  users: User[];
  restockOrders: RestockOrder[];
  suppliers: Supplier[];
  settings: any;
}

export class BackupService {
  private static readonly BACKUP_KEY = 'pos_backup';
  private static readonly MAX_BACKUPS = 10;

  static createBackup(data: Omit<BackupData, 'version' | 'timestamp'>): void {
    try {
      const backup: BackupData = {
        version: '1.0.0',
        timestamp: new Date(),
        ...data
      };

      const backups = this.getBackups();
      backups.unshift(backup);

      // Keep only the latest backups
      if (backups.length > this.MAX_BACKUPS) {
        backups.splice(this.MAX_BACKUPS);
      }

      localStorage.setItem(this.BACKUP_KEY, JSON.stringify(backups));
      console.log('Backup created successfully');
    } catch (error) {
      console.error('Failed to create backup:', error);
      throw new Error('Failed to create backup');
    }
  }

  static getBackups(): BackupData[] {
    try {
      const stored = localStorage.getItem(this.BACKUP_KEY);
      if (!stored) return [];

      const backups = JSON.parse(stored);
      return backups.map((backup: any) => ({
        ...backup,
        timestamp: new Date(backup.timestamp)
      }));
    } catch (error) {
      console.error('Failed to load backups:', error);
      return [];
    }
  }

  static restoreBackup(backup: BackupData): void {
    try {
      // Store the backup data in separate keys for the app to pick up
      localStorage.setItem('restored_transactions', JSON.stringify(backup.transactions));
      localStorage.setItem('restored_products', JSON.stringify(backup.products));
      localStorage.setItem('restored_users', JSON.stringify(backup.users));
      localStorage.setItem('restored_restock_orders', JSON.stringify(backup.restockOrders));
      localStorage.setItem('restore_timestamp', new Date().toISOString());
      
      console.log('Backup restored successfully');
      alert('Backup restored successfully. Please refresh the page to see the changes.');
    } catch (error) {
      console.error('Failed to restore backup:', error);
      throw new Error('Failed to restore backup');
    }
  }

  static exportBackup(backup: BackupData): void {
    try {
      const dataStr = JSON.stringify(backup, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `pos_backup_${backup.timestamp.toISOString().split('T')[0]}.json`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export backup:', error);
      throw new Error('Failed to export backup');
    }
  }

  static importBackup(file: File): Promise<BackupData> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const backup = JSON.parse(e.target?.result as string);
          backup.timestamp = new Date(backup.timestamp);
          resolve(backup);
        } catch (error) {
          reject(new Error('Invalid backup file format'));
        }
      };
      
      reader.onerror = () => reject(new Error('Failed to read backup file'));
      reader.readAsText(file);
    });
  }

  static deleteBackup(timestamp: Date): void {
    try {
      const backups = this.getBackups();
      const filtered = backups.filter(b => b.timestamp.getTime() !== timestamp.getTime());
      localStorage.setItem(this.BACKUP_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('Failed to delete backup:', error);
      throw new Error('Failed to delete backup');
    }
  }

  static clearAllBackups(): void {
    try {
      localStorage.removeItem(this.BACKUP_KEY);
    } catch (error) {
      console.error('Failed to clear backups:', error);
      throw new Error('Failed to clear backups');
    }
  }
}