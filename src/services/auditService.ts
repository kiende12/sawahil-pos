import { supabase } from '../lib/supabase';
import { AuditLogEntry, SuspiciousActivity, User } from '../types';

export interface AuditChange {
  field: string;
  fieldLabel: string;
  oldValue: any;
  newValue: any;
  changeType: 'added' | 'modified' | 'removed';
}

export class AuditService {
  private static instance: AuditService;

  static getInstance(): AuditService {
    if (!AuditService.instance) {
      AuditService.instance = new AuditService();
    }
    return AuditService.instance;
  }

  // Audit Logs
  async createAuditLog(auditEntry: Omit<AuditLogEntry, 'id'>): Promise<AuditLogEntry> {
    const { data, error } = await supabase
      .from('audit_logs')
      .insert({
        timestamp: auditEntry.timestamp.toISOString(),
        user_id: auditEntry.userId,
        user_role: auditEntry.userRole,
        user_name: auditEntry.userName,
        action: auditEntry.action,
        entity_type: auditEntry.entityType,
        entity_id: auditEntry.entityId,
        entity_name: auditEntry.entityName,
        changes: auditEntry.changes,
        ip_address: auditEntry.ipAddress,
        user_agent: auditEntry.userAgent,
        severity: auditEntry.severity,
        description: auditEntry.description,
        metadata: { ...auditEntry }
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      timestamp: new Date(data.timestamp),
      userId: data.user_id,
      userRole: data.user_role,
      userName: data.user_name,
      action: data.action,
      entityType: data.entity_type,
      entityId: data.entity_id,
      entityName: data.entity_name,
      changes: data.changes,
      ipAddress: data.ip_address,
      userAgent: data.user_agent,
      severity: data.severity,
      description: data.description
    };
  }

  async getAuditLogs(limit?: number, offset?: number): Promise<AuditLogEntry[]> {
    let query = supabase
      .from('audit_logs')
      .select('*')
      .order('timestamp', { ascending: false });

    if (limit) {
      query = query.limit(limit);
    }

    if (offset) {
      query = query.range(offset, offset + (limit || 50) - 1);
    }

    const { data, error } = await query;

    if (error) throw error;

    return data.map(log => ({
      id: log.id,
      timestamp: new Date(log.timestamp),
      userId: log.user_id,
      userRole: log.user_role,
      userName: log.user_name,
      action: log.action,
      entityType: log.entity_type,
      entityId: log.entity_id,
      entityName: log.entity_name,
      changes: log.changes,
      ipAddress: log.ip_address,
      userAgent: log.user_agent,
      severity: log.severity,
      description: log.description
    }));
  }

  async getAuditLogsByDateRange(startDate: Date, endDate: Date): Promise<AuditLogEntry[]> {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .gte('timestamp', startDate.toISOString())
      .lte('timestamp', endDate.toISOString())
      .order('timestamp', { ascending: false });

    if (error) throw error;

    return data.map(log => ({
      id: log.id,
      timestamp: new Date(log.timestamp),
      userId: log.user_id,
      userRole: log.user_role,
      userName: log.user_name,
      action: log.action,
      entityType: log.entity_type,
      entityId: log.entity_id,
      entityName: log.entity_name,
      changes: log.changes,
      ipAddress: log.ip_address,
      userAgent: log.user_agent,
      severity: log.severity,
      description: log.description
    }));
  }

  async getAuditLogsByUser(userId: string, limit?: number): Promise<AuditLogEntry[]> {
    let query = supabase
      .from('audit_logs')
      .select('*')
      .eq('user_id', userId)
      .order('timestamp', { ascending: false });

    if (limit) {
      query = query.limit(limit);
    }

    const { data, error } = await query;

    if (error) throw error;

    return data.map(log => ({
      id: log.id,
      timestamp: new Date(log.timestamp),
      userId: log.user_id,
      userRole: log.user_role,
      userName: log.user_name,
      action: log.action,
      entityType: log.entity_type,
      entityId: log.entity_id,
      entityName: log.entity_name,
      changes: log.changes,
      ipAddress: log.ip_address,
      userAgent: log.user_agent,
      severity: log.severity,
      description: log.description
    }));
  }

  async getAuditLogsByEntity(entityType: string, entityId: string): Promise<AuditLogEntry[]> {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .eq('entity_type', entityType)
      .eq('entity_id', entityId)
      .order('timestamp', { ascending: false });

    if (error) throw error;

    return data.map(log => ({
      id: log.id,
      timestamp: new Date(log.timestamp),
      userId: log.user_id,
      userRole: log.user_role,
      userName: log.user_name,
      action: log.action,
      entityType: log.entity_type,
      entityId: log.entity_id,
      entityName: log.entity_name,
      changes: log.changes,
      ipAddress: log.ip_address,
      userAgent: log.user_agent,
      severity: log.severity,
      description: log.description
    }));
  }

  // Suspicious Activities
  async createSuspiciousActivity(activity: Omit<SuspiciousActivity, 'id'>): Promise<SuspiciousActivity> {
    const { data, error } = await supabase
      .from('suspicious_activities')
      .insert({
        timestamp: activity.timestamp.toISOString(),
        user_id: activity.userId,
        user_name: activity.userName,
        activity_type: activity.activityType,
        description: activity.description,
        severity: activity.severity,
        related_audit_ids: activity.relatedAuditIds,
        is_resolved: activity.isResolved,
        resolved_by: activity.resolvedBy,
        resolved_at: activity.resolvedAt?.toISOString(),
        notes: activity.notes,
        metadata: { ...activity }
      })
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      timestamp: new Date(data.timestamp),
      userId: data.user_id,
      userName: data.user_name,
      activityType: data.activity_type,
      description: data.description,
      severity: data.severity,
      relatedAuditIds: data.related_audit_ids,
      isResolved: data.is_resolved,
      resolvedBy: data.resolved_by,
      resolvedAt: data.resolved_at ? new Date(data.resolved_at) : undefined,
      notes: data.notes
    };
  }

  async getSuspiciousActivities(includeResolved: boolean = false): Promise<SuspiciousActivity[]> {
    let query = supabase
      .from('suspicious_activities')
      .select('*')
      .order('timestamp', { ascending: false });

    if (!includeResolved) {
      query = query.eq('is_resolved', false);
    }

    const { data, error } = await query;

    if (error) throw error;

    return data.map(activity => ({
      id: activity.id,
      timestamp: new Date(activity.timestamp),
      userId: activity.user_id,
      userName: activity.user_name,
      activityType: activity.activity_type,
      description: activity.description,
      severity: activity.severity,
      relatedAuditIds: activity.related_audit_ids,
      isResolved: activity.is_resolved,
      resolvedBy: activity.resolved_by,
      resolvedAt: activity.resolved_at ? new Date(activity.resolved_at) : undefined,
      notes: activity.notes
    }));
  }

  async resolveSuspiciousActivity(activityId: string, resolvedBy: string, notes?: string): Promise<void> {
    const { error } = await supabase
      .from('suspicious_activities')
      .update({
        is_resolved: true,
        resolved_by: resolvedBy,
        resolved_at: new Date().toISOString(),
        notes: notes
      })
      .eq('id', activityId);

    if (error) throw error;
  }

  async updateSuspiciousActivity(activityId: string, updates: Partial<SuspiciousActivity>): Promise<void> {
    const updateData: any = {};

    if (updates.description) updateData.description = updates.description;
    if (updates.severity) updateData.severity = updates.severity;
    if (updates.relatedAuditIds) updateData.related_audit_ids = updates.relatedAuditIds;
    if (updates.isResolved !== undefined) updateData.is_resolved = updates.isResolved;
    if (updates.resolvedBy) updateData.resolved_by = updates.resolvedBy;
    if (updates.resolvedAt) updateData.resolved_at = updates.resolvedAt.toISOString();
    if (updates.notes !== undefined) updateData.notes = updates.notes;

    const { error } = await supabase
      .from('suspicious_activities')
      .update(updateData)
      .eq('id', activityId);

    if (error) throw error;
  }

  // Statistics and Analytics
  async getAuditStatistics(startDate?: Date, endDate?: Date): Promise<any> {
    const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
    const end = endDate || new Date();

    const { data, error } = await supabase.rpc('get_audit_statistics', {
      start_date: start.toISOString(),
      end_date: end.toISOString()
    });

    if (error) throw error;
    return data;
  }

  async getUserActivitySummary(userId: string, daysBack: number = 7): Promise<any> {
    const { data, error } = await supabase.rpc('get_user_activity_summary', {
      target_user_id: userId,
      days_back: daysBack
    });

    if (error) throw error;
    return data;
  }

  // Cleanup functions
  async cleanOldAuditLogs(daysToKeep: number = 90): Promise<number> {
    const { data, error } = await supabase.rpc('clean_old_audit_logs', {
      days_to_keep: daysToKeep
    });

    if (error) throw error;
    return data;
  }

  // Real-time subscriptions
  subscribeToAuditLogs(callback: (payload: any) => void) {
    return supabase
      .channel('audit_logs_changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'audit_logs' 
        }, 
        callback
      )
      .subscribe();
  }

  subscribeToSuspiciousActivities(callback: (payload: any) => void) {
    return supabase
      .channel('suspicious_activities_changes')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'suspicious_activities' 
        }, 
        callback
      )
      .subscribe();
  }

  // Batch operations for better performance
  async createAuditLogsBatch(auditEntries: Omit<AuditLogEntry, 'id'>[]): Promise<AuditLogEntry[]> {
    const insertData = auditEntries.map(entry => ({
      timestamp: entry.timestamp.toISOString(),
      user_id: entry.userId,
      user_role: entry.userRole,
      user_name: entry.userName,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId,
      entity_name: entry.entityName,
      changes: entry.changes,
      ip_address: entry.ipAddress,
      user_agent: entry.userAgent,
      severity: entry.severity,
      description: entry.description,
      metadata: { ...entry }
    }));

    const { data, error } = await supabase
      .from('audit_logs')
      .insert(insertData)
      .select();

    if (error) throw error;

    return data.map(log => ({
      id: log.id,
      timestamp: new Date(log.timestamp),
      userId: log.user_id,
      userRole: log.user_role,
      userName: log.user_name,
      action: log.action,
      entityType: log.entity_type,
      entityId: log.entity_id,
      entityName: log.entity_name,
      changes: log.changes,
      ipAddress: log.ip_address,
      userAgent: log.user_agent,
      severity: log.severity,
      description: log.description
    }));
  }

  // Search functionality
  async searchAuditLogs(searchTerm: string, filters?: {
    severity?: string;
    entityType?: string;
    action?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<AuditLogEntry[]> {
    let query = supabase
      .from('audit_logs')
      .select('*');

    // Apply text search
    if (searchTerm) {
      query = query.or(`user_name.ilike.%${searchTerm}%,entity_name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);
    }

    // Apply filters
    if (filters?.severity && filters.severity !== 'all') {
      query = query.eq('severity', filters.severity);
    }

    if (filters?.entityType && filters.entityType !== 'all') {
      query = query.eq('entity_type', filters.entityType);
    }

    if (filters?.action && filters.action !== 'all') {
      query = query.eq('action', filters.action);
    }

    if (filters?.startDate) {
      query = query.gte('timestamp', filters.startDate.toISOString());
    }

    if (filters?.endDate) {
      query = query.lte('timestamp', filters.endDate.toISOString());
    }

    query = query.order('timestamp', { ascending: false }).limit(500);

    const { data, error } = await query;

    if (error) throw error;

    return data.map(log => ({
      id: log.id,
      timestamp: new Date(log.timestamp),
      userId: log.user_id,
      userRole: log.user_role,
      userName: log.user_name,
      action: log.action,
      entityType: log.entity_type,
      entityId: log.entity_id,
      entityName: log.entity_name,
      changes: log.changes,
      ipAddress: log.ip_address,
      userAgent: log.user_agent,
      severity: log.severity,
      description: log.description
    }));
  }
}