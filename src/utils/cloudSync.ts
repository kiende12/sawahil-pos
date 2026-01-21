import { Transaction, Product, RestockOrder } from '../types';

export interface SyncData {
  transactions: Transaction[];
  products: Product[];
  restockOrders: RestockOrder[];
  lastSync: Date;
}

export class CloudSyncService {
  private static instance: CloudSyncService;
  private isOnline: boolean = navigator.onLine;

  static getInstance(): CloudSyncService {
    if (!CloudSyncService.instance) {
      CloudSyncService.instance = new CloudSyncService();
    }
    return CloudSyncService.instance;
  }

  constructor() {
    // Monitor online status
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.syncPendingData();
    });
    
    window.addEventListener('offline', () => {
      this.isOnline = false;
    });
  }

  async syncToCloud(data: SyncData): Promise<boolean> {
    if (!this.isOnline) {
      this.storePendingSync(data);
      return false;
    }

    try {
      // Simulate cloud API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // In a real implementation, this would be an actual API call
      console.log('Data synced to cloud:', data);
      
      localStorage.setItem('lastSync', new Date().toISOString());
      this.clearPendingSync();
      
      return true;
    } catch (error) {
      console.error('Cloud sync failed:', error);
      this.storePendingSync(data);
      return false;
    }
  }

  async syncFromCloud(): Promise<SyncData | null> {
    if (!this.isOnline) {
      return null;
    }

    try {
      // Simulate cloud API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // In a real implementation, this would fetch from actual cloud storage
      const lastSync = localStorage.getItem('lastSync');
      
      return {
        transactions: [],
        products: [],
        restockOrders: [],
        lastSync: lastSync ? new Date(lastSync) : new Date()
      };
    } catch (error) {
      console.error('Cloud sync failed:', error);
      return null;
    }
  }

  private storePendingSync(data: SyncData): void {
    localStorage.setItem('pendingSync', JSON.stringify(data));
  }

  private clearPendingSync(): void {
    localStorage.removeItem('pendingSync');
  }

  private async syncPendingData(): Promise<void> {
    const pending = localStorage.getItem('pendingSync');
    if (pending) {
      try {
        const data = JSON.parse(pending);
        await this.syncToCloud(data);
      } catch (error) {
        console.error('Failed to sync pending data:', error);
      }
    }
  }

  getLastSyncTime(): Date | null {
    const lastSync = localStorage.getItem('lastSync');
    return lastSync ? new Date(lastSync) : null;
  }

  isOnlineStatus(): boolean {
    return this.isOnline;
  }
}