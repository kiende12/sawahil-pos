import React, { useState, useEffect } from 'react';
import { Shield, AlertTriangle, Eye, Download, Filter, Search, Clock, User, Settings, CheckCircle, XCircle, FileText, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { AuditLogger } from '../utils/auditLogger';
import { AuditService } from '../services/auditService';
import { AuditLogEntry, SuspiciousActivity, User as UserType } from '../types';
import { ExcelExportService } from '../utils/excelExport';

interface AuditTrailProps {
  currentUser: UserType | null;
}

export default function AuditTrail({ currentUser }: AuditTrailProps) {
  const [auditLogger] = useState(() => AuditLogger.getInstance());
  const [auditService] = useState(() => AuditService.getInstance());
  const [activeTab, setActiveTab] = useState<'audit' | 'suspicious'>('audit');
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [suspiciousActivities, setSuspiciousActivities] = useState<SuspiciousActivity[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterEntityType, setFilterEntityType] = useState('all');
  const [filterAction, setFilterAction] = useState('all');
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Last 7 days
    endDate: new Date().toISOString().split('T')[0]
  });

  // Monitor online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    initializeAuditData();
    
    // Refresh data every 30 seconds if online
    const interval = setInterval(() => {
      if (isOnline) {
        loadAuditData();
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [isOnline]);

  const initializeAuditData = async () => {
    setIsRefreshing(true);
    try {
      // First try to sync from Supabase
      if (isOnline) {
        await auditLogger.forceRefresh();
        setLastSyncTime(auditLogger.getLastSyncTime());
      }
      
      // Load data (either from Supabase or local storage)
      loadAuditData();
    } catch (error) {
      console.error('Failed to initialize audit data:', error);
      // Fallback to local data
      loadAuditData();
    } finally {
      setIsRefreshing(false);
    }
  };

  const loadAuditData = () => {
    setAuditLogs(auditLogger.getAuditLogs(500)); // Load last 500 entries
    setSuspiciousActivities(auditLogger.getSuspiciousActivities(false)); // Only unresolved
    setLastSyncTime(auditLogger.getLastSyncTime());
  };

  const handleManualRefresh = async () => {
    if (!isOnline) {
      alert('Cannot refresh while offline. Please check your internet connection.');
      return;
    }

    setIsRefreshing(true);
    try {
      await auditLogger.forceRefresh();
      loadAuditData();
      alert('Audit data refreshed successfully!');
    } catch (error) {
      console.error('Failed to refresh audit data:', error);
      alert('Failed to refresh data. Please try again.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSearch = async () => {
    if (!isOnline || !searchTerm.trim()) {
      // Use local search if offline or no search term
      return;
    }

    try {
      const searchResults = await auditLogger.searchAuditLogs(searchTerm, {
        severity: filterSeverity !== 'all' ? filterSeverity : undefined,
        entityType: filterEntityType !== 'all' ? filterEntityType : undefined,
        action: filterAction !== 'all' ? filterAction : undefined,
        startDate: new Date(dateRange.startDate),
        endDate: new Date(dateRange.endDate)
      });
      
      setAuditLogs(searchResults);
    } catch (error) {
      console.error('Search failed:', error);
      // Fallback to local filtering
    }
  };

  // Trigger search when filters change (debounced)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm.trim() && isOnline) {
        handleSearch();
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, filterSeverity, filterEntityType, filterAction, dateRange]);

  const filteredAuditLogs = auditLogs.filter(log => {
    const matchesSearch = 
      log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.entityName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.id.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesSeverity = filterSeverity === 'all' || log.severity === filterSeverity;
    const matchesEntityType = filterEntityType === 'all' || log.entityType === filterEntityType;
    const matchesAction = filterAction === 'all' || log.action === filterAction;

    const logDate = log.timestamp.toISOString().split('T')[0];
    const matchesDateRange = logDate >= dateRange.startDate && logDate <= dateRange.endDate;

    return matchesSearch && matchesSeverity && matchesEntityType && matchesAction && matchesDateRange;
  });

  const filteredSuspiciousActivities = suspiciousActivities.filter(activity =>
    activity.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    activity.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low': return 'bg-blue-100 text-blue-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'critical': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'create': return 'bg-green-100 text-green-800';
      case 'update': return 'bg-blue-100 text-blue-800';
      case 'delete': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getEntityTypeIcon = (entityType: string) => {
    switch (entityType) {
      case 'product': return '📦';
      case 'user': return '👤';
      case 'supplier': return '🏢';
      case 'restock_order': return '🚚';
      case 'transaction': return '💰';
      case 'cash_drawer': return '💵';
      case 'expense': return '📊';
      case 'settings': return '⚙️';
      default: return '📄';
    }
  };

  const handleResolveSuspiciousActivity = (activityId: string) => {
    const notes = prompt('Enter resolution notes (optional):');
    if (currentUser) {
      auditLogger.resolveSuspiciousActivity(activityId, currentUser.id, notes || undefined);
      setSuspiciousActivities(auditLogger.getSuspiciousActivities(false));
    }
  };

  const exportAuditReport = () => {
    const startDate = new Date(dateRange.startDate);
    const endDate = new Date(dateRange.endDate);
    const reportData = auditLogger.exportAuditLogs(startDate, endDate);
    ExcelExportService.downloadExcel(reportData, `audit_trail_${dateRange.startDate}_to_${dateRange.endDate}`);
  };

  const exportSuspiciousActivitiesReport = () => {
    const reportData = auditLogger.exportSuspiciousActivities();
    ExcelExportService.downloadExcel(reportData, `suspicious_activities_${new Date().toISOString().split('T')[0]}`);
  };

  const unresolvedCount = suspiciousActivities.filter(a => !a.isResolved).length;
  const criticalCount = suspiciousActivities.filter(a => !a.isResolved && a.severity === 'critical').length;

  return (
    <div className="space-y-6">
      {/* Header with Alert Summary */}
      <div className="bg-gradient-to-r from-red-600 to-orange-600 rounded-xl shadow-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Security & Audit Trail</h1>
            <p className="text-red-100">Monitor all system changes and detect suspicious activities</p>
            <div className="flex items-center mt-2 space-x-2">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-green-300" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-300" />
              )}
              <span className="text-red-100 text-sm">
                {isOnline ? 'Online' : 'Offline'} • 
                {lastSyncTime ? ` Last sync: ${lastSyncTime.toLocaleTimeString()}` : ' Not synced'}
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{unresolvedCount}</div>
            <div className="text-red-100 text-sm">Unresolved Alerts</div>
            {criticalCount > 0 && (
              <div className="mt-2 bg-red-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                {criticalCount} CRITICAL
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sync Status Alert */}
      {!isOnline && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <WifiOff className="w-5 h-5 text-yellow-600 mr-2" />
            <div>
              <h4 className="font-medium text-yellow-800">Offline Mode</h4>
              <p className="text-sm text-yellow-700">
                Audit data will sync automatically when connection is restored. Some features may be limited.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex space-x-1">
            <button
              onClick={() => setActiveTab('audit')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
                activeTab === 'audit'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <FileText className="w-4 h-4 mr-2" />
              Audit Trail ({auditLogs.length})
            </button>
            <button
              onClick={() => setActiveTab('suspicious')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
                activeTab === 'suspicious'
                  ? 'bg-red-100 text-red-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              Suspicious Activities ({unresolvedCount})
              {criticalCount > 0 && (
                <span className="ml-2 bg-red-500 text-white px-2 py-1 rounded-full text-xs">
                  {criticalCount}
                </span>
              )}
            </button>
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={handleManualRefresh}
              disabled={isRefreshing || !isOnline}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Syncing...' : 'Refresh'}
            </button>
            <button
              onClick={activeTab === 'audit' ? exportAuditReport : exportSuspiciousActivitiesReport}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && isOnline) {
                    handleSearch();
                  }
                }}
              />
              {isOnline && searchTerm.trim() && (
                <button
                  onClick={handleSearch}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-blue-600 hover:text-blue-800"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {activeTab === 'audit' && (
            <>
              <div>
                <select
                  value={filterSeverity}
                  onChange={(e) => setFilterSeverity(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Severities</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              <div>
                <select
                  value={filterEntityType}
                  onChange={(e) => setFilterEntityType(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Types</option>
                  <option value="product">Products</option>
                  <option value="user">Users</option>
                  <option value="supplier">Suppliers</option>
                  <option value="transaction">Transactions</option>
                  <option value="cash_drawer">Cash Drawer</option>
                  <option value="expense">Expenses</option>
                  <option value="settings">Settings</option>
                </select>
              </div>

              <div>
                <select
                  value={filterAction}
                  onChange={(e) => setFilterAction(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Actions</option>
                  <option value="create">Create</option>
                  <option value="update">Update</option>
                  <option value="delete">Delete</option>
                </select>
              </div>
            </>
          )}

          <div>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Audit Trail Tab */}
        {activeTab === 'audit' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Timestamp
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Action
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Entity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Changes
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Severity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAuditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div>
                        <div>{log.timestamp.toLocaleDateString()}</div>
                        <div className="text-gray-500 text-xs">{log.timestamp.toLocaleTimeString()}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <User className="w-4 h-4 text-gray-400 mr-2" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">{log.userName}</div>
                          <div className="text-xs text-gray-500 capitalize">{log.userRole}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="mr-2">{getEntityTypeIcon(log.entityType)}</span>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{log.entityName}</div>
                          <div className="text-xs text-gray-500 capitalize">{log.entityType.replace('_', ' ')}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="max-w-xs">
                        {log.changes.slice(0, 2).map((change, index) => (
                          <div key={index} className="text-xs text-gray-600 mb-1">
                            <span className="font-medium">{change.fieldLabel}:</span>
                            <span className="text-red-600 line-through ml-1">{change.oldValue}</span>
                            <span className="text-green-600 ml-1">→ {change.newValue}</span>
                          </div>
                        ))}
                        {log.changes.length > 2 && (
                          <div className="text-xs text-gray-500">
                            +{log.changes.length - 2} more changes
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${getSeverityColor(log.severity)}`}>
                        {log.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="text-blue-600 hover:text-blue-900 flex items-center"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredAuditLogs.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Shield className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No audit logs found matching your criteria.</p>
                {!isOnline && (
                  <p className="text-sm text-yellow-600 mt-2">
                    Limited to local data while offline.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Suspicious Activities Tab */}
        {activeTab === 'suspicious' && (
          <div className="space-y-4">
            {filteredSuspiciousActivities.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-500" />
                <p className="text-lg font-medium text-green-600">No Suspicious Activities Detected</p>
                <p className="text-gray-500">All system activities appear normal.</p>
              </div>
            ) : (
              filteredSuspiciousActivities.map((activity) => (
                <div
                  key={activity.id}
                  className={`border-l-4 rounded-lg p-4 ${
                    activity.severity === 'critical'
                      ? 'border-red-500 bg-red-50'
                      : activity.severity === 'high'
                      ? 'border-orange-500 bg-orange-50'
                      : 'border-yellow-500 bg-yellow-50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center mb-2">
                        <AlertTriangle className={`w-5 h-5 mr-2 ${
                          activity.severity === 'critical' ? 'text-red-600' :
                          activity.severity === 'high' ? 'text-orange-600' : 'text-yellow-600'
                        }`} />
                        <h4 className="text-lg font-semibold text-gray-800 capitalize">
                          {activity.activityType.replace('_', ' ')}
                        </h4>
                        <span className={`ml-3 inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${getSeverityColor(activity.severity)}`}>
                          {activity.severity}
                        </span>
                      </div>
                      
                      <p className="text-gray-700 mb-2">{activity.description}</p>
                      
                      <div className="flex items-center text-sm text-gray-600 space-x-4">
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {activity.timestamp.toLocaleString()}
                        </div>
                        <div className="flex items-center">
                          <User className="w-4 h-4 mr-1" />
                          {activity.userName}
                        </div>
                        <div>
                          Related Logs: {activity.relatedAuditIds.length}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex space-x-2 ml-4">
                      <button
                        onClick={() => handleResolveSuspiciousActivity(activity.id)}
                        className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors flex items-center"
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Resolve
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Audit Log Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-4xl w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Audit Log Details</h3>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Log Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Log ID</label>
                    <p className="text-gray-900 font-mono text-sm">{selectedLog.id}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Timestamp</label>
                    <p className="text-gray-900">{selectedLog.timestamp.toLocaleString()}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">User</label>
                    <p className="text-gray-900">{selectedLog.userName} ({selectedLog.userRole})</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Action</label>
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${getActionColor(selectedLog.action)}`}>
                      {selectedLog.action}
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Entity Type</label>
                    <p className="text-gray-900 capitalize">{selectedLog.entityType.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Entity Name</label>
                    <p className="text-gray-900">{selectedLog.entityName}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Severity</label>
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${getSeverityColor(selectedLog.severity)}`}>
                      {selectedLog.severity}
                    </span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">IP Address</label>
                    <p className="text-gray-900 font-mono text-sm">{selectedLog.ipAddress || 'Unknown'}</p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{selectedLog.description}</p>
              </div>

              {/* Detailed Changes */}
              {selectedLog.changes.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">Detailed Changes</label>
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Field</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Change Type</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Old Value</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">New Value</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {selectedLog.changes.map((change, index) => (
                          <tr key={index}>
                            <td className="px-4 py-2 text-sm font-medium text-gray-900">
                              {change.fieldLabel}
                            </td>
                            <td className="px-4 py-2 text-sm">
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${
                                change.changeType === 'added' ? 'bg-green-100 text-green-800' :
                                change.changeType === 'removed' ? 'bg-red-100 text-red-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                                {change.changeType}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-900">
                              <span className={change.changeType !== 'added' ? 'line-through text-red-600' : ''}>
                                {change.oldValue || 'N/A'}
                              </span>
                            </td>
                            <td className="px-4 py-2 text-sm text-gray-900">
                              <span className={change.changeType !== 'removed' ? 'text-green-600 font-medium' : ''}>
                                {change.newValue || 'N/A'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Technical Details */}
              <div className="border-t border-gray-200 pt-4">
                <details className="cursor-pointer">
                  <summary className="text-sm font-medium text-gray-700 mb-2">Technical Details</summary>
                  <div className="bg-gray-50 p-3 rounded-lg text-xs font-mono text-gray-600">
                    <div><strong>User Agent:</strong> {selectedLog.userAgent}</div>
                    <div><strong>Entity ID:</strong> {selectedLog.entityId}</div>
                    <div><strong>User ID:</strong> {selectedLog.userId}</div>
                  </div>
                </details>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Real-time Alerts */}
      {unresolvedCount > 0 && (
        <div className="fixed bottom-4 right-4 z-40">
          <div className="bg-red-600 text-white p-4 rounded-lg shadow-lg max-w-sm">
            <div className="flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              <div>
                <div className="font-bold">Security Alert</div>
                <div className="text-sm">
                  {unresolvedCount} unresolved suspicious {unresolvedCount === 1 ? 'activity' : 'activities'}
                </div>
                {!isOnline && (
                  <div className="text-xs text-red-200 mt-1">
                    Offline - some alerts may be delayed
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}