import { AuditLogEntry, AuditChange, SuspiciousActivity, User, UserRole } from '../types';
import { AuditService } from '../services/auditService';

export class AuditLogger {
  private static instance: AuditLogger;
  private auditLogs: AuditLogEntry[] = [];
  private suspiciousActivities: SuspiciousActivity[] = [];
  private auditService: AuditService;
  private lastSyncTime: Date | null = null;

  static getInstance(): AuditLogger {
    if (!AuditLogger.instance) {
      AuditLogger.instance = new AuditLogger();
    }
    return AuditLogger.instance;
  }

  constructor() {
    this.auditService = AuditService.getInstance();
    this.loadAuditLogs();
    this.loadSuspiciousActivities();
    this.initializeRealtimeSync();
  }

  private initializeRealtimeSync(): void {
    // Subscribe to real-time updates for audit logs
    this.auditService.subscribeToAuditLogs((payload) => {
      console.log('Real-time audit log update:', payload);
      this.syncFromSupabase();
    });

    // Subscribe to real-time updates for suspicious activities
    this.auditService.subscribeToSuspiciousActivities((payload) => {
      console.log('Real-time suspicious activity update:', payload);
      this.syncSuspiciousActivitiesFromSupabase();
    });
  }

  async syncFromSupabase(): Promise<void> {
    try {
      console.log('Syncing audit logs from Supabase...');
      const supabaseAuditLogs = await this.auditService.getAuditLogs(1000); // Get last 1000 entries
      
      if (supabaseAuditLogs.length > 0) {
        console.log('Loaded audit logs from Supabase:', supabaseAuditLogs.length);
        this.auditLogs = supabaseAuditLogs;
        this.saveAuditLogs();
        this.lastSyncTime = new Date();
      }
    } catch (error) {
      console.error('Failed to sync audit logs from Supabase:', error);
    }
  }

  async syncSuspiciousActivitiesFromSupabase(): Promise<void> {
    try {
      console.log('Syncing suspicious activities from Supabase...');
      const supabaseActivities = await this.auditService.getSuspiciousActivities(true); // Include resolved
      
      if (supabaseActivities.length > 0) {
        console.log('Loaded suspicious activities from Supabase:', supabaseActivities.length);
        this.suspiciousActivities = supabaseActivities;
        this.saveSuspiciousActivities();
        this.lastSyncTime = new Date();
      }
    } catch (error) {
      console.error('Failed to sync suspicious activities from Supabase:', error);
    }
  }

  async syncToSupabase(): Promise<void> {
    try {
      // Sync any local audit logs that aren't in Supabase yet
      const localOnlyLogs = this.auditLogs.filter(log => 
        !log.id.includes('supabase') // Simple check for local vs Supabase entries
      );

      if (localOnlyLogs.length > 0) {
        console.log('Syncing local audit logs to Supabase:', localOnlyLogs.length);
        await this.auditService.createAuditLogsBatch(localOnlyLogs);
      }

      // Sync suspicious activities
      for (const activity of this.suspiciousActivities) {
        if (!activity.id.includes('supabase')) {
          try {
            await this.auditService.createSuspiciousActivity(activity);
          } catch (error) {
            console.error('Failed to sync suspicious activity:', error);
          }
        }
      }

      this.lastSyncTime = new Date();
      console.log('Audit data synced to Supabase successfully');
    } catch (error) {
      console.error('Failed to sync audit data to Supabase:', error);
    }
  }
  private loadAuditLogs(): void {
    try {
      const stored = localStorage.getItem('audit_logs');
      if (stored) {
        const parsed = JSON.parse(stored);
        this.auditLogs = parsed.map((log: any) => ({
          ...log,
          timestamp: new Date(log.timestamp)
        }));
      }
    } catch (error) {
      console.error('Failed to load audit logs:', error);
      this.auditLogs = [];
    }
  }

  private loadSuspiciousActivities(): void {
    try {
      const stored = localStorage.getItem('suspicious_activities');
      if (stored) {
        const parsed = JSON.parse(stored);
        this.suspiciousActivities = parsed.map((activity: any) => ({
          ...activity,
          timestamp: new Date(activity.timestamp),
          resolvedAt: activity.resolvedAt ? new Date(activity.resolvedAt) : undefined
        }));
      }
    } catch (error) {
      console.error('Failed to load suspicious activities:', error);
      this.suspiciousActivities = [];
    }
  }

  private saveAuditLogs(): void {
    try {
      localStorage.setItem('audit_logs', JSON.stringify(this.auditLogs));
    } catch (error) {
      console.error('Failed to save audit logs:', error);
    }
  }

  private saveSuspiciousActivities(): void {
    try {
      localStorage.setItem('suspicious_activities', JSON.stringify(this.suspiciousActivities));
    } catch (error) {
      console.error('Failed to save suspicious activities:', error);
    }
  }

  logAction(
    user: User,
    action: AuditLogEntry['action'],
    entityType: AuditLogEntry['entityType'],
    entityId: string,
    entityName: string,
    changes: AuditChange[],
    description?: string
  ): void {
    const auditEntry: AuditLogEntry = {
      id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      userId: user.id,
      userRole: user.role,
      userName: `${user.firstName} ${user.lastName}`,
      action,
      entityType,
      entityId,
      entityName,
      changes,
      ipAddress: this.getClientIP(),
      userAgent: navigator.userAgent,
      severity: this.calculateSeverity(action, entityType, changes),
      description: description || this.generateDescription(action, entityType, entityName, changes)
    };

    this.auditLogs.unshift(auditEntry);
    
    // Keep only last 1000 entries to prevent storage bloat
    if (this.auditLogs.length > 1000) {
      this.auditLogs = this.auditLogs.slice(0, 1000);
    }
    
    this.saveAuditLogs();

    // Check for suspicious activity
    this.checkForSuspiciousActivity(auditEntry);

    // Sync to Supabase immediately (non-blocking)
    this.auditService.createAuditLog(auditEntry).then(() => {
      console.log('Audit log synced to Supabase:', auditEntry.id);
    }).catch(error => {
      console.error('Failed to sync audit log to Supabase:', error);
    });

    console.log('Audit log created:', auditEntry);
  }

  private calculateSeverity(
    action: AuditLogEntry['action'],
    entityType: AuditLogEntry['entityType'],
    changes: AuditChange[]
  ): AuditLogEntry['severity'] {
    // Critical actions
    if (action === 'delete' && ['user', 'product'].includes(entityType)) {
      return 'critical';
    }

    // High severity changes
    const highSeverityFields = ['price', 'costPrice', 'stock', 'role', 'isActive'];
    const hasHighSeverityChange = changes.some(change => 
      highSeverityFields.includes(change.field)
    );

    if (hasHighSeverityChange) {
      // Check for large price changes
      const priceChanges = changes.filter(c => c.field === 'price');
      for (const change of priceChanges) {
        const oldPrice = parseFloat(change.oldValue) || 0;
        const newPrice = parseFloat(change.newValue) || 0;
        const percentChange = oldPrice > 0 ? Math.abs((newPrice - oldPrice) / oldPrice) * 100 : 0;
        
        if (percentChange > 50) { // More than 50% price change
          return 'critical';
        } else if (percentChange > 20) { // More than 20% price change
          return 'high';
        }
      }

      // Check for large stock changes
      const stockChanges = changes.filter(c => c.field === 'stock');
      for (const change of stockChanges) {
        const oldStock = parseInt(change.oldValue) || 0;
        const newStock = parseInt(change.newValue) || 0;
        const stockDifference = Math.abs(newStock - oldStock);
        
        if (stockDifference > 100) { // Large stock adjustment
          return 'high';
        }
      }

      return 'medium';
    }

    return 'low';
  }

  private generateDescription(
    action: AuditLogEntry['action'],
    entityType: AuditLogEntry['entityType'],
    entityName: string,
    changes: AuditChange[]
  ): string {
    const actionText = action.charAt(0).toUpperCase() + action.slice(1);
    const entityText = entityType.replace('_', ' ');
    
    if (changes.length === 0) {
      return `${actionText} ${entityText}: ${entityName}`;
    }

    const changeDescriptions = changes.map(change => {
      if (change.changeType === 'added') {
        return `added ${change.fieldLabel}: ${change.newValue}`;
      } else if (change.changeType === 'removed') {
        return `removed ${change.fieldLabel}: ${change.oldValue}`;
      } else {
        return `changed ${change.fieldLabel} from ${change.oldValue} to ${change.newValue}`;
      }
    });

    return `${actionText} ${entityText} "${entityName}": ${changeDescriptions.join(', ')}`;
  }

  private checkForSuspiciousActivity(auditEntry: AuditLogEntry): void {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const recentLogs = this.auditLogs.filter(log => 
      log.timestamp >= oneHourAgo && log.userId === auditEntry.userId
    );

    // Check for frequent edits (more than 20 edits in 1 hour)
    if (recentLogs.length > 20) {
      this.createSuspiciousActivity(
        auditEntry.userId,
        auditEntry.userName,
        'frequent_edits',
        `User made ${recentLogs.length} edits in the last hour`,
        'medium',
        [auditEntry.id]
      );
    }

    // Check for bulk price changes (more than 5 price changes in 10 minutes)
    const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000);
    const recentPriceChanges = recentLogs.filter(log => 
      log.timestamp >= tenMinutesAgo &&
      log.changes.some(change => change.field === 'price')
    );

    if (recentPriceChanges.length > 5) {
      this.createSuspiciousActivity(
        auditEntry.userId,
        auditEntry.userName,
        'bulk_price_change',
        `User changed prices on ${recentPriceChanges.length} products in 10 minutes`,
        'high',
        recentPriceChanges.map(log => log.id)
      );
    }

    // Check for unusual hours (outside 6 AM - 11 PM)
    const hour = now.getHours();
    if (hour < 6 || hour > 23) {
      this.createSuspiciousActivity(
        auditEntry.userId,
        auditEntry.userName,
        'unusual_hours',
        `User activity detected at ${now.toLocaleTimeString()} (outside normal business hours)`,
        'medium',
        [auditEntry.id]
      );
    }

    // Check for large stock manipulations
    const stockChanges = auditEntry.changes.filter(change => change.field === 'stock');
    for (const change of stockChanges) {
      const oldStock = parseInt(change.oldValue) || 0;
      const newStock = parseInt(change.newValue) || 0;
      const stockDifference = Math.abs(newStock - oldStock);
      
      if (stockDifference > 50) {
        this.createSuspiciousActivity(
          auditEntry.userId,
          auditEntry.userName,
          'stock_manipulation',
          `Large stock adjustment: ${oldStock} → ${newStock} units for ${auditEntry.entityName}`,
          stockDifference > 100 ? 'high' : 'medium',
          [auditEntry.id]
        );
      }
    }

    // Check for large discounts
    const discountChanges = auditEntry.changes.filter(change => 
      change.field.includes('discount') || change.fieldLabel.toLowerCase().includes('discount')
    );
    
    for (const change of discountChanges) {
      const discountValue = parseFloat(change.newValue) || 0;
      if (discountValue > 1000) { // Discount over KSh 1000
        this.createSuspiciousActivity(
          auditEntry.userId,
          auditEntry.userName,
          'large_discount',
          `Large discount applied: ${change.newValue} on ${auditEntry.entityName}`,
          discountValue > 5000 ? 'critical' : 'high',
          [auditEntry.id]
        );
      }
    }
  }

  private createSuspiciousActivity(
    userId: string,
    userName: string,
    activityType: SuspiciousActivity['activityType'],
    description: string,
    severity: SuspiciousActivity['severity'],
    relatedAuditIds: string[]
  ): void {
    // Check if similar activity already exists in the last hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const existingActivity = this.suspiciousActivities.find(activity =>
      activity.userId === userId &&
      activity.activityType === activityType &&
      activity.timestamp >= oneHourAgo &&
      !activity.isResolved
    );

    if (existingActivity) {
      // Update existing activity
      existingActivity.relatedAuditIds.push(...relatedAuditIds);
      existingActivity.description = description;
      existingActivity.timestamp = new Date();

      // Sync update to Supabase immediately (non-blocking)
      this.auditService.updateSuspiciousActivity(existingActivity.id, {
        description: existingActivity.description,
        relatedAuditIds: existingActivity.relatedAuditIds,
        timestamp: existingActivity.timestamp
      }).then(() => {
        console.log('Suspicious activity updated in Supabase:', existingActivity.id);
      }).catch(error => {
        console.error('Failed to update suspicious activity in Supabase:', error);
      });
    } else {
      // Create new suspicious activity
      const suspiciousActivity: SuspiciousActivity = {
        id: crypto.randomUUID(),
        timestamp: new Date(),
        userId,
        userName,
        activityType,
        description,
        severity,
        relatedAuditIds,
        isResolved: false
      };

      this.suspiciousActivities.unshift(suspiciousActivity);

      // Sync to Supabase immediately (non-blocking)
      this.auditService.createSuspiciousActivity(suspiciousActivity).then(() => {
        console.log('Suspicious activity synced to Supabase:', suspiciousActivity.id);
      }).catch(error => {
        console.error('Failed to sync suspicious activity to Supabase:', error);
      });
    }

    this.saveSuspiciousActivities();

    // Show alert for high/critical severity
    if (severity === 'high' || severity === 'critical') {
      this.showSuspiciousActivityAlert(description, severity);
    }
  }

  private showSuspiciousActivityAlert(description: string, severity: SuspiciousActivity['severity']): void {
    // Create a non-blocking notification
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Suspicious Activity Detected', {
        body: description,
        icon: '/vite.svg'
      });
    } else {
      // Fallback to console warning
      console.warn(`🚨 SUSPICIOUS ACTIVITY (${severity.toUpperCase()}): ${description}`);
    }
  }

  private getClientIP(): string {
    // In a real implementation, this would get the actual client IP
    // For now, return a placeholder
    return 'localhost';
  }

  // Public methods for retrieving audit data
  getAuditLogs(limit?: number): AuditLogEntry[] {
    const logs = [...this.auditLogs].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return limit ? logs.slice(0, limit) : logs;
  }

  getAuditLogsForEntity(entityType: string, entityId: string): AuditLogEntry[] {
    return this.auditLogs.filter(log => 
      log.entityType === entityType && log.entityId === entityId
    ).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  getAuditLogsForUser(userId: string, limit?: number): AuditLogEntry[] {
    const logs = this.auditLogs.filter(log => log.userId === userId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return limit ? logs.slice(0, limit) : logs;
  }

  getAuditLogsForDateRange(startDate: Date, endDate: Date): AuditLogEntry[] {
    // For date range queries, prefer Supabase data for accuracy
    this.auditService.getAuditLogsByDateRange(startDate, endDate).then(logs => {
      this.auditLogs = logs;
      this.saveAuditLogs();
    }).catch(error => {
      console.error('Failed to get audit logs by date range from Supabase:', error);
    });

    // Return local data immediately, will be updated by the async call above
    return this.auditLogs.filter(log => 
      log.timestamp >= startDate && log.timestamp <= endDate
    ).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  getSuspiciousActivities(includeResolved: boolean = false): SuspiciousActivity[] {
    const activities = includeResolved 
      ? this.suspiciousActivities 
      : this.suspiciousActivities.filter(activity => !activity.isResolved);
    
    return activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  getLastSyncTime(): Date | null {
    return this.lastSyncTime;
  }

  // Force refresh from Supabase
  async forceRefresh(): Promise<void> {
    await Promise.all([
      this.syncFromSupabase(),
      this.syncSuspiciousActivitiesFromSupabase()
    ]);
  }

  // Search functionality using Supabase
  async searchAuditLogs(searchTerm: string, filters?: {
    severity?: string;
    entityType?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<AuditLogEntry[]> {
    try {
      const results = await this.auditService.searchAuditLogs(searchTerm, filters);
      return results;
    } catch (error) {
      console.error('Failed to search audit logs in Supabase:', error);
      // Fallback to local search
      return this.getAuditLogs().filter(log =>
        log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.entityName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
  }

  resolveSuspiciousActivity(activityId: string, resolvedBy: string, notes?: string): void {
    const activity = this.suspiciousActivities.find(a => a.id === activityId);
    if (activity) {
      activity.isResolved = true;
      activity.resolvedBy = resolvedBy;
      activity.resolvedAt = new Date();
      activity.notes = notes;
      this.saveSuspiciousActivities();

      // Sync resolution to Supabase
      this.auditService.resolveSuspiciousActivity(activityId, resolvedBy, notes).catch(error => {
        console.error('Failed to sync suspicious activity resolution to Supabase:', error);
      });
    }
  }

  // Helper method to compare objects and generate changes
  static compareObjects(oldObj: any, newObj: any, fieldLabels: { [key: string]: string }): AuditChange[] {
    const changes: AuditChange[] = [];
    const allKeys = new Set([...Object.keys(oldObj || {}), ...Object.keys(newObj || {})]);

    for (const key of allKeys) {
      const oldValue = oldObj?.[key];
      const newValue = newObj?.[key];
      const fieldLabel = fieldLabels[key] || key;

      if (oldValue === undefined && newValue !== undefined) {
        changes.push({
          field: key,
          fieldLabel,
          oldValue: null,
          newValue,
          changeType: 'added'
        });
      } else if (oldValue !== undefined && newValue === undefined) {
        changes.push({
          field: key,
          fieldLabel,
          oldValue,
          newValue: null,
          changeType: 'removed'
        });
      } else if (oldValue !== newValue) {
        // Handle different data types
        let oldDisplay = oldValue;
        let newDisplay = newValue;

        if (typeof oldValue === 'boolean') {
          oldDisplay = oldValue ? 'Yes' : 'No';
          newDisplay = newValue ? 'Yes' : 'No';
        } else if (typeof oldValue === 'number' && key.toLowerCase().includes('price')) {
          oldDisplay = `KSh ${oldValue.toLocaleString()}`;
          newDisplay = `KSh ${newValue.toLocaleString()}`;
        } else if (typeof oldValue === 'number') {
          oldDisplay = oldValue.toLocaleString();
          newDisplay = newValue.toLocaleString();
        }

        changes.push({
          field: key,
          fieldLabel,
          oldValue: oldDisplay,
          newValue: newDisplay,
          changeType: 'modified'
        });
      }
    }

    return changes;
  }

  // Export audit logs
  exportAuditLogs(startDate?: Date, endDate?: Date): any[] {
    const logsToExport = startDate && endDate 
      ? this.getAuditLogsForDateRange(startDate, endDate)
      : this.auditLogs;

    const reportData = [
      ['THREE DOTS POS - AUDIT TRAIL REPORT'],
      ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
      ['Total Entries', logsToExport.length.toString()],
      [''],
      ['Timestamp', 'User', 'Role', 'Action', 'Entity Type', 'Entity Name', 'Changes', 'Severity', 'Description'],
      ...logsToExport.map(log => [
        log.timestamp.toLocaleString(),
        log.userName,
        log.userRole,
        log.action,
        log.entityType,
        log.entityName,
        log.changes.map(c => `${c.fieldLabel}: ${c.oldValue} → ${c.newValue}`).join('; '),
        log.severity,
        log.description
      ])
    ];

    return reportData;
  }

  // Export suspicious activities
  exportSuspiciousActivities(): any[] {
    const reportData = [
      ['SAWAHIL POS - SUSPICIOUS ACTIVITIES REPORT'],
      ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
      ['Total Activities', this.suspiciousActivities.length.toString()],
      ['Unresolved', this.suspiciousActivities.filter(a => !a.isResolved).length.toString()],
      [''],
      ['Timestamp', 'User', 'Activity Type', 'Description', 'Severity', 'Status', 'Resolved By', 'Resolved At', 'Notes'],
      ...this.suspiciousActivities.map(activity => [
        activity.timestamp.toLocaleString(),
        activity.userName,
        activity.activityType.replace('_', ' '),
        activity.description,
        activity.severity,
        activity.isResolved ? 'Resolved' : 'Open',
        activity.resolvedBy || '',
        activity.resolvedAt?.toLocaleString() || '',
        activity.notes || ''
      ])
    ];

    return reportData;
  }

  // Clear old audit logs (older than specified days)
  clearOldAuditLogs(daysToKeep: number = 90): void {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    const originalCount = this.auditLogs.length;
    this.auditLogs = this.auditLogs.filter(log => log.timestamp >= cutoffDate);
    
    this.saveAuditLogs();
    
    const removedCount = originalCount - this.auditLogs.length;
    if (removedCount > 0) {
      console.log(`Cleared ${removedCount} old audit log entries`);
    }
  }
}