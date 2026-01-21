import { DailyStockRecord, StockMovement, Product, Transaction } from '../types';
import { SupabaseService } from '../services/supabaseService';

export class StockTrackingService {
  private static instance: StockTrackingService;
  private stockRecords: DailyStockRecord[] = [];

  static getInstance(): StockTrackingService {
    if (!StockTrackingService.instance) {
      StockTrackingService.instance = new StockTrackingService();
    }
    return StockTrackingService.instance;
  }

  constructor() {
    this.loadStockRecords();
  }

  private loadStockRecords(): void {
    const stored = localStorage.getItem('stockRecords');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        this.stockRecords = parsed.map((record: any) => ({
          ...record,
          date: new Date(record.date),
          stockMovements: record.stockMovements.map((movement: any) => ({
            ...movement,
            timestamp: new Date(movement.timestamp)
          }))
        }));
      } catch (error) {
        console.error('Failed to load stock records:', error);
        this.stockRecords = [];
      }
    }
  }

  private saveStockRecords(): void {
    localStorage.setItem('stockRecords', JSON.stringify(this.stockRecords));
  }

  initializeDailyStock(products: Product[], date: Date = new Date()): void {
    const dateKey = this.getDateKey(date);
    
    products.forEach(product => {
      const existingRecord = this.stockRecords.find(
        record => record.productId === product.id && this.getDateKey(record.date) === dateKey
      );

      if (!existingRecord) {
        // Get previous day's closing stock or use current stock
        const previousRecord = this.getPreviousDayRecord(product.id, date);
        const openingStock = previousRecord ? previousRecord.closingStock : product.stock;

        const newRecord: DailyStockRecord = {
          id: `stock_${product.id}_${dateKey}`,
          date: new Date(date),
          productId: product.id,
          openingStock,
          closingStock: openingStock,
          stockMovements: []
        };

        this.stockRecords.push(newRecord);
      } else {
        // Update existing record's closing stock to match current product stock
        // This ensures the record reflects any recent changes
        const currentMovements = existingRecord.stockMovements.reduce((sum, movement) => {
          if (movement.type === 'sale') return sum - movement.quantity;
          if (movement.type === 'restock') return sum + movement.quantity;
          if (movement.type === 'adjustment') return sum + movement.quantity;
          return sum;
        }, existingRecord.openingStock);
        
        // If there's a discrepancy, it means stock was updated outside of recorded movements
        if (currentMovements !== product.stock) {
          existingRecord.closingStock = product.stock;
        }
      }
    });

    this.saveStockRecords();
  }

  recordStockMovement(
    productId: string, 
    type: StockMovement['type'], 
    quantity: number, 
    reason?: string,
    transactionId?: string,
    date: Date = new Date()
  ): void {
    try {
      const dateKey = this.getDateKey(date);
      let record = this.stockRecords.find(
        r => r.productId === productId && this.getDateKey(r.date) === dateKey
      );

      if (!record) {
        // Create record if it doesn't exist
        const previousRecord = this.getPreviousDayRecord(productId, date);
        record = {
          id: `stock_${productId}_${dateKey}`,
          date: new Date(date),
          productId,
          openingStock: previousRecord ? previousRecord.closingStock : 0,
          closingStock: previousRecord ? previousRecord.closingStock : 0,
          stockMovements: []
        };
        this.stockRecords.push(record);

        // Sync to Supabase
        this.syncRecordToSupabase(record).catch(error => {
          console.error('Failed to sync stock record to Supabase:', error);
        });
      }

      const movement: StockMovement = {
        id: `movement_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date(),
        type,
        quantity,
        reason,
        transactionId
      };

      record.stockMovements.push(movement);

      // Update closing stock based on movement type
      if (type === 'sale') {
        record.closingStock -= quantity;
      } else if (type === 'restock') {
        record.closingStock += quantity;
      } else if (type === 'adjustment') {
        record.closingStock += quantity; // quantity can be negative for reductions
      }

      this.saveStockRecords();

      // Sync to Supabase
      this.syncRecordToSupabase(record).catch(error => {
        console.error('Failed to sync updated stock record to Supabase:', error);
      });
    } catch (error) {
      console.error('Error recording stock movement:', error);
      throw new Error(`Failed to record stock movement: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  recordSaleTransaction(transaction: Transaction): void {
    transaction.items.forEach(item => {
      this.recordStockMovement(
        item.product.id,
        'sale',
        item.quantity,
        `Sale - Transaction ${transaction.id}${item.discount ? ` (Discount: ${item.discount.type === 'percentage' ? item.discount.value + '%' : 'KSh ' + item.discount.value})` : ''}`,
        transaction.id,
        transaction.timestamp
      );
    });
  }

  recordRestock(productId: string, quantity: number, reason: string = 'Restock'): void {
    this.recordStockMovement(productId, 'restock', quantity, reason);
  }

  recordStockAdjustment(productId: string, adjustment: number, reason: string): void {
    this.recordStockMovement(productId, 'adjustment', adjustment, reason);
  }

  getDailyStockRecord(productId: string, date: Date): DailyStockRecord | null {
    const dateKey = this.getDateKey(date);
    return this.stockRecords.find(
      record => record.productId === productId && this.getDateKey(record.date) === dateKey
    ) || null;
  }

  getStockRecordsForDateRange(startDate: Date, endDate: Date): DailyStockRecord[] {
    return this.stockRecords.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate >= startDate && recordDate <= endDate;
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

  getProductStockHistory(productId: string, startDate: Date, endDate: Date): DailyStockRecord[] {
    return this.stockRecords.filter(record => {
      const recordDate = new Date(record.date);
      return record.productId === productId && recordDate >= startDate && recordDate <= endDate;
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

  getAllStockRecordsForDate(date: Date): DailyStockRecord[] {
    const dateKey = this.getDateKey(date);
    return this.stockRecords.filter(
      record => this.getDateKey(record.date) === dateKey
    );
  }

  private getPreviousDayRecord(productId: string, currentDate: Date): DailyStockRecord | null {
    const previousDay = new Date(currentDate);
    previousDay.setDate(previousDay.getDate() - 1);
    
    // Look for records going back up to 30 days
    for (let i = 0; i < 30; i++) {
      const checkDate = new Date(previousDay);
      checkDate.setDate(checkDate.getDate() - i);
      
      const record = this.getDailyStockRecord(productId, checkDate);
      if (record) {
        return record;
      }
    }
    
    return null;
  }

  private getDateKey(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  // Utility method to get stock summary for a specific date
  getStockSummaryForDate(date: Date, products: Product[]): {
    productId: string;
    productName: string;
    openingStock: number;
    closingStock: number;
    totalSales: number;
    totalRestocks: number;
    netMovement: number;
  }[] {
    return products.map(product => {
      const record = this.getDailyStockRecord(product.id, date);
      
      if (!record) {
        return {
          productId: product.id,
          productName: product.name,
          openingStock: 0,
          closingStock: 0,
          totalSales: 0,
          totalRestocks: 0,
          netMovement: 0
        };
      }

      const totalSales = record.stockMovements
        .filter(m => m.type === 'sale')
        .reduce((sum, m) => sum + m.quantity, 0);

      const totalRestocks = record.stockMovements
        .filter(m => m.type === 'restock')
        .reduce((sum, m) => sum + m.quantity, 0);

      const netMovement = record.closingStock - record.openingStock;

      return {
        productId: product.id,
        productName: product.name,
        openingStock: record.openingStock,
        closingStock: record.closingStock,
        totalSales,
        totalRestocks,
        netMovement
      };
    });
  }

  private async syncRecordToSupabase(record: DailyStockRecord): Promise<void> {
    try {
      await SupabaseService.createDailyStockRecord(record);
    } catch (error) {
      console.error('Failed to sync daily stock record to Supabase:', error);
    }
  }
}