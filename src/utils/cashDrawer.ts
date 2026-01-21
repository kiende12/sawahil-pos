import { CashDrawerSession, CashDrawerEntry, PaymentMethod, Transaction } from '../types';
import { SupabaseService } from '../services/supabaseService';

export class CashDrawerService {
  private static instance: CashDrawerService;
  private sessions: CashDrawerSession[] = [];
  private currentSession: CashDrawerSession | null = null;
  private lastSyncTime: Date | null = null;

  static getInstance(): CashDrawerService {
    if (!CashDrawerService.instance) {
      CashDrawerService.instance = new CashDrawerService();
    }
    return CashDrawerService.instance;
  }

  constructor() {
    this.initializeData();
  }

  private async initializeData(): Promise<void> {
    // First try to load from Supabase
    try {
      await this.syncFromSupabase();
    } catch (error) {
      console.error('Failed to sync from Supabase, loading local data:', error);
      this.loadLocalSessions();
    }
  }

  private loadLocalSessions(): void {
    const stored = localStorage.getItem('cashDrawerSessions');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        this.sessions = parsed.map((session: any) => ({
          ...session,
          startTime: new Date(session.startTime),
          endTime: session.endTime ? new Date(session.endTime) : undefined,
          entries: session.entries.map((entry: any) => ({
            ...entry,
            timestamp: new Date(entry.timestamp)
          }))
        }));
        
        // Find active session
        this.currentSession = this.sessions.find(s => s.isActive) || null;
      } catch (error) {
        console.error('Failed to load cash drawer sessions:', error);
        this.sessions = [];
        this.currentSession = null;
      }
    }
  }

  async syncFromSupabase(): Promise<void> {
    try {
      console.log('Syncing cash drawer data from Supabase...');
      const supabaseSessions = await SupabaseService.getCashDrawerSessions();
      
      if (supabaseSessions.length > 0) {
        console.log('Loaded cash drawer sessions from Supabase:', supabaseSessions.length);
        this.sessions = supabaseSessions.sort((a, b) => b.startTime.getTime() - a.startTime.getTime());
        
        // Find active session from Supabase data - ensure we get the most recent active session
        const activeSessions = this.sessions.filter(s => s.isActive);
        this.currentSession = activeSessions.length > 0 ? activeSessions[0] : null;
        
        // Update local storage with Supabase data
        this.saveSessions();
        this.lastSyncTime = new Date();
        
        console.log('Cash drawer data synced from Supabase successfully. Active session:', this.currentSession?.id || 'None');
      } else {
        console.log('No cash drawer sessions found in Supabase');
        this.loadLocalSessions();
      }
    } catch (error) {
      console.error('Failed to sync cash drawer data from Supabase:', error);
      this.loadLocalSessions();
      throw error;
    }
  }

  async syncToSupabase(): Promise<void> {
    try {
      console.log('Syncing cash drawer data to Supabase...');
      
      // Sync all sessions to Supabase
      for (const session of this.sessions) {
        try {
          const validUserId = this.isValidUUID(session.userId) ? session.userId : null;
          await SupabaseService.createCashDrawerSession(session, validUserId);
          
          // Sync all entries for this session
          for (const entry of session.entries) {
            const validEntryUserId = this.isValidUUID(entry.userId) ? entry.userId : null;
            await SupabaseService.createCashDrawerEntry({
              ...entry,
              sessionId: session.id,
              userId: validEntryUserId
            });
          }
        } catch (error) {
          console.error(`Failed to sync session ${session.id} to Supabase:`, error);
        }
      }
      
      this.lastSyncTime = new Date();
      console.log('Cash drawer data synced to Supabase successfully');
    } catch (error) {
      console.error('Failed to sync cash drawer data to Supabase:', error);
      throw error;
    }
  }
  private saveSessions(): void {
    localStorage.setItem('cashDrawerSessions', JSON.stringify(this.sessions));
  }

  openDrawer(userId: string, openingBalances: { cash: number; mpesa: number; card: number }): CashDrawerSession {
    // Close any existing active session
    if (this.currentSession) {
      this.closeDrawer(userId);
    }

    const session: CashDrawerSession = {
      id: `session_${Date.now()}`,
      userId,
      startTime: new Date(),
      openingBalance: openingBalances,
      entries: [],
      isActive: true
    };

    // Add opening entries
    Object.entries(openingBalances).forEach(([method, amount]) => {
      if (amount > 0) {
        const entry: CashDrawerEntry = {
          id: `entry_${Date.now()}_${method}`,
          timestamp: new Date(),
          type: 'opening',
          amount,
          paymentMethod: method as PaymentMethod,
          description: `Opening balance - ${method}`,
          userId,
          runningBalance: amount
        };
        session.entries.push(entry);
      }
    });

    this.sessions.push(session);
    this.currentSession = session;
    this.saveSessions();

    // Sync to Supabase
    this.syncSessionToSupabase(session, userId).catch(error => {
      console.error('Failed to sync new session to Supabase:', error);
    });

    return session;
  }

  closeDrawer(userId: string, closingBalances?: { cash: number; mpesa: number; card: number }): void {
    if (!this.currentSession) return;

    const calculatedBalances = this.getCurrentBalances();
    
    this.currentSession.endTime = new Date();
    this.currentSession.closingBalance = closingBalances || calculatedBalances;
    this.currentSession.isActive = false;

    // Add closing entries if balances provided
    if (closingBalances) {
      Object.entries(closingBalances).forEach(([method, amount]) => {
        const entry: CashDrawerEntry = {
          id: `entry_${Date.now()}_${method}_closing`,
          timestamp: new Date(),
          type: 'closing',
          amount,
          paymentMethod: method as PaymentMethod,
          description: `Closing balance - ${method}`,
          userId,
          runningBalance: amount
        };
        this.currentSession!.entries.push(entry);
      });
    }

    const sessionToSync = { ...this.currentSession };
    this.currentSession = null;
    this.saveSessions();

    // Sync to Supabase
    this.syncSessionToSupabase(sessionToSync, userId).catch(error => {
      console.error('Failed to sync closed session to Supabase:', error);
    });
    
    console.log('Cash drawer closed successfully. Current session:', this.currentSession);
  }

  recordTransaction(transaction: Transaction): void {
    if (!this.currentSession) return;

    try {
      if (transaction.paymentDetails?.splitPayments) {
        // Handle split payments
        transaction.paymentDetails.splitPayments.forEach(payment => {
          const entry: CashDrawerEntry = {
            id: `entry_${Date.now()}_${payment.method}_${Math.random().toString(36).substr(2, 9)}`,
            timestamp: transaction.timestamp,
            type: 'sale',
            amount: payment.amount,
            paymentMethod: payment.method,
            description: `Sale - Transaction ${transaction.id} (Split Payment)`,
            transactionId: transaction.id,
            userId: this.currentSession!.userId,
            runningBalance: this.calculateRunningBalance(payment.method, payment.amount)
          };
          this.currentSession!.entries.push(entry);
          
          // Sync each entry immediately
          this.syncEntryToSupabase(entry).catch(error => {
            console.error('Failed to sync split payment entry to Supabase:', error);
          });
        });
      } else {
        // Single payment
        const entry: CashDrawerEntry = {
          id: `entry_${Date.now()}_${transaction.paymentMethod}`,
          timestamp: transaction.timestamp,
          type: 'sale',
          amount: transaction.total,
          paymentMethod: transaction.paymentMethod,
          description: `Sale - Transaction ${transaction.id}`,
          transactionId: transaction.id,
          userId: this.currentSession!.userId,
          runningBalance: this.calculateRunningBalance(transaction.paymentMethod, transaction.total)
        };
        this.currentSession!.entries.push(entry);
        
        // Sync entry immediately
        this.syncEntryToSupabase(entry).catch(error => {
          console.error('Failed to sync transaction entry to Supabase:', error);
        });
      }

      this.saveSessions();

    } catch (error) {
      console.error('Error recording transaction in cash drawer:', error);
      throw new Error(`Failed to record transaction in cash drawer: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  recordExpense(amount: number, paymentMethod: PaymentMethod, description: string, userId: string): void {
    if (!this.currentSession) return;

    const entry: CashDrawerEntry = {
      id: `entry_${Date.now()}_expense`,
      timestamp: new Date(),
      type: 'expense',
      amount: -amount, // Negative for expenses
      paymentMethod,
      description,
      userId,
      runningBalance: this.calculateRunningBalance(paymentMethod, -amount)
    };

    this.currentSession.entries.push(entry);
    this.saveSessions();

    // Sync entry to Supabase
    this.syncEntryToSupabase(entry).catch(error => {
      console.error('Failed to sync expense entry to Supabase:', error);
    });
  }

  recordDeposit(amount: number, paymentMethod: PaymentMethod, description: string, userId: string): void {
    if (!this.currentSession) return;

    const entry: CashDrawerEntry = {
      id: `entry_${Date.now()}_deposit`,
      timestamp: new Date(),
      type: 'deposit',
      amount,
      paymentMethod,
      description,
      userId,
      runningBalance: this.calculateRunningBalance(paymentMethod, amount)
    };

    this.currentSession.entries.push(entry);
    this.saveSessions();

    // Sync entry to Supabase
    this.syncEntryToSupabase(entry).catch(error => {
      console.error('Failed to sync deposit entry to Supabase:', error);
    });
  }

  private calculateRunningBalance(paymentMethod: PaymentMethod, amount: number): number {
    if (!this.currentSession) return 0;

    const methodEntries = this.currentSession.entries.filter(e => e.paymentMethod === paymentMethod);
    return methodEntries.reduce((sum, entry) => sum + entry.amount, 0) + amount;
  }

  getCurrentBalances(): { cash: number; mpesa: number; card: number } {
    if (!this.currentSession) {
      return { cash: 0, mpesa: 0, card: 0 };
    }

    const balances = { cash: 0, mpesa: 0, card: 0 };

    this.currentSession.entries.forEach(entry => {
      balances[entry.paymentMethod] += entry.amount;
    });

    return balances;
  }

  getCurrentSession(): CashDrawerSession | null {
    return this.currentSession;
  }

  getAllSessions(): CashDrawerSession[] {
    return [...this.sessions].sort((a, b) => b.startTime.getTime() - a.startTime.getTime());
  }

  getSessionById(sessionId: string): CashDrawerSession | null {
    return this.sessions.find(s => s.id === sessionId) || null;
  }

  getSessionsForDateRange(startDate: Date, endDate: Date): CashDrawerSession[] {
    return this.sessions.filter(session => {
      const sessionDate = session.startTime;
      return sessionDate >= startDate && sessionDate <= endDate;
    });
  }

  getLastSyncTime(): Date | null {
    return this.lastSyncTime;
  }

  // Force refresh from Supabase
  async forceRefresh(): Promise<void> {
    try {
      await this.syncFromSupabase();
    } catch (error) {
      console.error('Failed to force refresh cash drawer data:', error);
      throw error;
    }
  }
  exportCashDrawerReport(startDate: Date, endDate: Date): any[] {
    const sessions = this.getSessionsForDateRange(startDate, endDate);

    const reportData = [
      ['SAWAHIL POS - CASH DRAWER REPORT'],
      ['Period', `${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}`],
      ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
      [''],
      ['SESSION SUMMARY'],
      ['Session ID', 'User', 'Start Time', 'End Time', 'Opening Cash', 'Opening M-Pesa', 'Opening Card', 'Closing Cash', 'Closing M-Pesa', 'Closing Card', 'Status'],
      ...sessions.map(session => [
        session.id,
        session.userId,
        session.startTime.toLocaleString(),
        session.endTime?.toLocaleString() || 'Active',
        session.openingBalance.cash.toFixed(2),
        session.openingBalance.mpesa.toFixed(2),
        session.openingBalance.card.toFixed(2),
        session.closingBalance?.cash.toFixed(2) || 'N/A',
        session.closingBalance?.mpesa.toFixed(2) || 'N/A',
        session.closingBalance?.card.toFixed(2) || 'N/A',
        session.isActive ? 'Active' : 'Closed'
      ]),
      [''],
      ['DETAILED ENTRIES'],
      ['Entry ID', 'Session ID', 'Timestamp', 'Type', 'Payment Method', 'Amount', 'Description', 'Transaction ID', 'Running Balance']
    ];

    sessions.forEach(session => {
      session.entries.forEach(entry => {
        reportData.push([
          entry.id,
          session.id,
          entry.timestamp.toLocaleString(),
          entry.type,
          entry.paymentMethod,
          entry.amount.toFixed(2),
          entry.description,
          entry.transactionId || '',
          entry.runningBalance.toFixed(2)
        ]);
      });
    });

    return reportData;
  }

  private async syncSessionToSupabase(session: CashDrawerSession, userId: string): Promise<void> {
    try {
      // Validate userId format
      const validUserId = this.isValidUUID(userId) ? userId : null;
      
      // Use upsert to handle both create and update
      await SupabaseService.upsertCashDrawerSession(session, validUserId);
      console.log('Cash drawer session synced to Supabase:', session.id);
      
      // Sync all entries
      for (const entry of session.entries) {
        await this.syncEntryToSupabase(entry);
      }
      
      this.lastSyncTime = new Date();
    } catch (error) {
      console.error('Failed to sync cash drawer session to Supabase:', error);
      // Don't throw error to prevent blocking local functionality
    }
  }

  private async syncEntryToSupabase(entry: CashDrawerEntry): Promise<void> {
    try {
      // Validate userId format
      const validUserId = this.isValidUUID(entry.userId) ? entry.userId : null;
      
      await SupabaseService.createCashDrawerEntry({
        ...entry,
        sessionId: this.currentSession?.id,
        userId: validUserId
      });
      console.log('Cash drawer entry synced to Supabase:', entry.id);
      this.lastSyncTime = new Date();
    } catch (error) {
      console.error('Failed to sync cash drawer entry to Supabase:', error);
      // Don't throw error to prevent blocking local functionality
    }
  }

  // Helper function to validate UUID format
  private isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }
}