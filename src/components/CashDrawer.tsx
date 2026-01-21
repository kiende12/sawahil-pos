import React, { useState, useEffect } from 'react';
import { DollarSign, Plus, Minus, Clock, X, Save, Calculator, Smartphone, CreditCard, Banknote, Download, Eye, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { CashDrawerService } from '../utils/cashDrawer';
import { CashDrawerSession, User } from '../types';
import { formatCurrency } from '../utils/calculations';
import { ExcelExportService } from '../utils/excelExport';
import { SupabaseService } from '../services/supabaseService';

interface CashDrawerProps {
  currentUser: User;
  transactions?: Transaction[];
}

export default function CashDrawer({ currentUser, transactions = [] }: CashDrawerProps) {
  const [cashDrawerService] = useState(() => CashDrawerService.getInstance());
  const [currentSession, setCurrentSession] = useState<CashDrawerSession | null>(null);
  const [allSessions, setAllSessions] = useState<CashDrawerSession[]>([]);
  const [showOpenModal, setShowOpenModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [showSessionDetails, setShowSessionDetails] = useState<CashDrawerSession | null>(null);
  const [transactionType, setTransactionType] = useState<'deposit' | 'expense'>('deposit');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  const [openingBalances, setOpeningBalances] = useState({
    cash: 0,
    mpesa: 0,
    card: 0
  });

  const [closingBalances, setClosingBalances] = useState({
    cash: 0,
    mpesa: 0,
    card: 0
  });

  const [transactionForm, setTransactionForm] = useState({
    amount: 0,
    paymentMethod: 'cash' as 'cash' | 'mpesa' | 'card',
    description: ''
  });

  const [sessions, setSessions] = useState<CashDrawerSession[]>([]);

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
    const loadCashDrawerData = async () => {
      setIsRefreshing(true);
      try {
        // Force sync from Supabase to get latest data
        await cashDrawerService.syncFromSupabase();
        
        // Update local state
        setCurrentSession(cashDrawerService.getCurrentSession());
        setSessions(cashDrawerService.getAllSessions());
        setLastSyncTime(cashDrawerService.getLastSyncTime());
      } catch (error) {
        console.error('Failed to load cash drawer data:', error);
        // Fallback to local data
        setCurrentSession(cashDrawerService.getCurrentSession());
        setSessions(cashDrawerService.getAllSessions());
      } finally {
        setIsRefreshing(false);
      }
    };
    
    loadCashDrawerData();
  }, []); // Only load once on mount
  
  // Periodic sync for cash drawer data
  useEffect(() => {
    const syncCashDrawerData = async () => {
      if (!isOnline) return;
      
      try {
        await cashDrawerService.syncFromSupabase();
        
        // Only update if there are actual changes to prevent UI flickering
        const newCurrentSession = cashDrawerService.getCurrentSession();
        const newSessions = cashDrawerService.getAllSessions();
        const newLastSyncTime = cashDrawerService.getLastSyncTime();
        
        setCurrentSession(newCurrentSession);
        setSessions(newSessions);
        setLastSyncTime(newLastSyncTime);
      } catch (error) {
        console.error('Failed to sync cash drawer data:', error);
      }
    };
    
    // Sync data every 10 seconds
    const interval = setInterval(syncCashDrawerData, 10000);
    return () => clearInterval(interval);
  }, [isOnline]);

  // Manual refresh function
  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      await cashDrawerService.forceRefresh();
      setCurrentSession(cashDrawerService.getCurrentSession());
      setSessions(cashDrawerService.getAllSessions());
      setLastSyncTime(cashDrawerService.getLastSyncTime());
    } catch (error) {
      console.error('Failed to refresh cash drawer data:', error);
      alert('Failed to refresh data. Please check your connection and try again.');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleOpenDrawer = () => {
    console.log('Opening cash drawer with balances:', openingBalances);
    const session = cashDrawerService.openDrawer(currentUser.id, openingBalances);
    setCurrentSession(session);
    setSessions(cashDrawerService.getAllSessions());
    setLastSyncTime(cashDrawerService.getLastSyncTime());
    setShowOpenModal(false);
    setOpeningBalances({ cash: 0, mpesa: 0, card: 0 });
  };

  const handleCloseDrawer = () => {
    console.log('Closing cash drawer with balances:', closingBalances);
    cashDrawerService.closeDrawer(currentUser.id, closingBalances);
    
    // Force update the state immediately
    const updatedSessions = cashDrawerService.getAllSessions();
    setSessions(updatedSessions);
    setCurrentSession(cashDrawerService.getCurrentSession());
    setLastSyncTime(new Date());
    
    setShowCloseModal(false);
    setClosingBalances({ cash: 0, mpesa: 0, card: 0 });
  };

  const handleTransaction = () => {
    console.log('Adding cash drawer transaction:', transactionForm);
    if (transactionType === 'deposit') {
      cashDrawerService.recordDeposit(
        transactionForm.amount,
        transactionForm.paymentMethod,
        transactionForm.description,
        currentUser.id
      );
    } else {
      cashDrawerService.recordExpense(
        transactionForm.amount,
        transactionForm.paymentMethod,
        transactionForm.description,
        currentUser.id
      );
    }

    setCurrentSession(cashDrawerService.getCurrentSession());
    setSessions(cashDrawerService.getAllSessions());
    setLastSyncTime(cashDrawerService.getLastSyncTime());
    setShowTransactionModal(false);
    setTransactionForm({ amount: 0, paymentMethod: 'cash', description: '' });
  };

  const currentBalances = currentSession ? cashDrawerService.getCurrentBalances() : { cash: 0, mpesa: 0, card: 0 };

  const exportCashDrawerReport = () => {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30); // Last 30 days
    const endDate = new Date();
    
    const reportData = cashDrawerService.exportCashDrawerReport(startDate, endDate);
    ExcelExportService.downloadExcel(reportData, `cash_drawer_report_${endDate.toISOString().split('T')[0]}`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <DollarSign className="w-6 h-6 text-green-600 mr-2" />
            <h2 className="text-2xl font-bold text-gray-800">Cash Drawer Management</h2>
            <div className="ml-4 flex items-center space-x-2">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-green-500" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-500" />
              )}
              {lastSyncTime && (
                <span className="text-xs text-gray-500">
                  Last sync: {lastSyncTime.toLocaleTimeString()}
                </span>
              )}
            </div>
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
              onClick={exportCashDrawerReport}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </button>
            {!currentSession ? (
              <button
                onClick={() => setShowOpenModal(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center"
              >
                <Plus className="w-4 h-4 mr-2" />
                Open Drawer
              </button>
            ) : (
              <>
                <button
                  onClick={() => setShowTransactionModal(true)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                >
                  <Calculator className="w-4 h-4 mr-2" />
                  Add Transaction
                </button>
                <button
                  onClick={() => setShowCloseModal(true)}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center"
                >
                  <Minus className="w-4 h-4 mr-2" />
                  Close Drawer
                </button>
              </>
            )}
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
                  Cash drawer data will sync automatically when connection is restored.
                </p>
              </div>
            </div>
          </div>
        )}
        {/* Current Session Status */}
        {currentSession ? (
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-green-800">Active Session</h3>
              <div className="text-right">
                <div className="text-sm text-green-600">
                  Started: {currentSession.startTime.toLocaleString()}
                </div>
                <div className="text-xs text-green-500">
                  Session ID: {currentSession.id.slice(-8)}
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg p-4 border border-green-200">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <Banknote className="w-5 h-5 text-green-600 mr-2" />
                    <span className="font-medium text-gray-700">Cash</span>
                  </div>
                </div>
                <div className="text-2xl font-bold text-green-600">
                  {formatCurrency(currentBalances.cash)}
                </div>
                <div className="text-sm text-gray-500">
                  Opening: {formatCurrency(currentSession.openingBalance.cash)}
                </div>
              </div>

              <div className="bg-white rounded-lg p-4 border border-purple-200">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <Smartphone className="w-5 h-5 text-purple-600 mr-2" />
                    <span className="font-medium text-gray-700">M-Pesa</span>
                  </div>
                </div>
                <div className="text-2xl font-bold text-purple-600">
                  {formatCurrency(currentBalances.mpesa)}
                </div>
                <div className="text-sm text-gray-500">
                  Opening: {formatCurrency(currentSession.openingBalance.mpesa)}
                </div>
              </div>

              <div className="bg-white rounded-lg p-4 border border-blue-200">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center">
                    <CreditCard className="w-5 h-5 text-blue-600 mr-2" />
                    <span className="font-medium text-gray-700">Card</span>
                  </div>
                </div>
                <div className="text-2xl font-bold text-blue-600">
                  {formatCurrency(currentBalances.card)}
                </div>
                <div className="text-sm text-gray-500">
                  Opening: {formatCurrency(currentSession.openingBalance.card)}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-green-200">
              <div className="flex justify-between items-center">
                <span className="text-lg font-semibold text-gray-800">Total Amount on Hand:</span>
                <span className="text-2xl font-bold text-green-600">
                  {formatCurrency(currentBalances.cash + currentBalances.mpesa + currentBalances.card)}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-6 text-center">
            <Clock className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-gray-600 mb-2">No Active Session</h3>
            <p className="text-gray-500">Open the cash drawer to start tracking transactions</p>
            {!isOnline && (
              <p className="text-yellow-600 text-sm mt-2">
                Note: You're offline. Session data will sync when connection is restored.
              </p>
            )}
          </div>
        )}

        {/* Session History */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Session History</h3>
            <div className="text-sm text-gray-600">
              {sessions.length} sessions • {sessions.filter(s => s.isActive).length} active
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Session ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Start Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    End Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Opening
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Closing
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Entries
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {sessions.slice(0, 10).map((session) => {
                  const totalOpening = session.openingBalance.cash + session.openingBalance.mpesa + session.openingBalance.card;
                  const totalClosing = session.closingBalance 
                    ? session.closingBalance.cash + session.closingBalance.mpesa + session.closingBalance.card
                    : 0;

                  return (
                    <tr key={session.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {(session?.id || '').slice(-8)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {session?.userId ? session.userId.slice(-8) : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {session?.startTime ? session.startTime.toLocaleString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {session?.endTime ? session.endTime.toLocaleString() : 'Active'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {session?.openingBalance ? formatCurrency(totalOpening) : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {session?.closingBalance ? formatCurrency(totalClosing) : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {session?.entries ? session.entries.length : 0} entries
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          session?.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {session?.isActive ? 'Active' : 'Closed'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => setShowSessionDetails(session)}
                          className="text-blue-600 hover:text-blue-900 flex items-center"
                        >
                          <Eye className="w-4 h-4 mr-1" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          
          {sessions.length === 0 && (
            <div className="text-center py-8 text-gray-500 border border-gray-200 rounded-lg">
              <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No cash drawer sessions found.</p>
              <button
                onClick={handleManualRefresh}
                disabled={isRefreshing || !isOnline}
                className="mt-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isRefreshing ? 'Refreshing...' : 'Refresh Data'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Open Drawer Modal */}
      {showOpenModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Open Cash Drawer</h3>
              <button
                onClick={() => setShowOpenModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Opening Cash Amount
                </label>
                <input
                  type="number"
                  value={openingBalances.cash}
                  onChange={(e) => setOpeningBalances({ ...openingBalances, cash: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-transparent keyboard-decimal touch-manipulation"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Opening M-Pesa Amount
                </label>
                <input
                  type="number"
                  value={openingBalances.mpesa}
                  onChange={(e) => setOpeningBalances({ ...openingBalances, mpesa: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-transparent keyboard-decimal touch-manipulation"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Opening Card Amount
                </label>
                <input
                  type="number"
                  value={openingBalances.card}
                  onChange={(e) => setOpeningBalances({ ...openingBalances, card: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-transparent keyboard-decimal touch-manipulation"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  autoComplete="off"
                />
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>Total Opening Balance:</span>
                  <span className="text-green-600">
                    {formatCurrency(openingBalances.cash + openingBalances.mpesa + openingBalances.card)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  onClick={() => setShowOpenModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleOpenDrawer}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Open Drawer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Close Drawer Modal */}
      {showCloseModal && currentSession && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Close Cash Drawer</h3>
              <button
                onClick={() => setShowCloseModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <h4 className="font-medium text-blue-800 mb-2">Expected Balances</h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Cash:</span>
                    <span className="font-medium">{formatCurrency(currentBalances.cash)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>M-Pesa:</span>
                    <span className="font-medium">{formatCurrency(currentBalances.mpesa)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Card:</span>
                    <span className="font-medium">{formatCurrency(currentBalances.card)}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Actual Cash Count
                </label>
                <input
                  type="number"
                  value={closingBalances.cash}
                  onChange={(e) => setClosingBalances({ ...closingBalances, cash: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-red-500 focus:border-transparent keyboard-decimal touch-manipulation"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Actual M-Pesa Amount
                </label>
                <input
                  type="number"
                  value={closingBalances.mpesa}
                  onChange={(e) => setClosingBalances({ ...closingBalances, mpesa: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-red-500 focus:border-transparent keyboard-decimal touch-manipulation"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  autoComplete="off"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Actual Card Amount
                </label>
                <input
                  type="number"
                  value={closingBalances.card}
                  onChange={(e) => setClosingBalances({ ...closingBalances, card: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-red-500 focus:border-transparent keyboard-decimal touch-manipulation"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  autoComplete="off"
                />
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>Total Closing Balance:</span>
                  <span className="text-red-600">
                    {formatCurrency(closingBalances.cash + closingBalances.mpesa + closingBalances.card)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  onClick={() => setShowCloseModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCloseDrawer}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Close Drawer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Transaction Modal */}
      {showTransactionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Add Transaction</h3>
              <button
                onClick={() => setShowTransactionModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Transaction Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setTransactionType('deposit')}
                    className={`p-3 border rounded-lg text-center ${
                      transactionType === 'deposit'
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <Plus className="w-5 h-5 mx-auto mb-1" />
                    Deposit
                  </button>
                  <button
                    onClick={() => setTransactionType('expense')}
                    className={`p-3 border rounded-lg text-center ${
                      transactionType === 'expense'
                        ? 'border-red-500 bg-red-50 text-red-700'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <Minus className="w-5 h-5 mx-auto mb-1" />
                    Expense
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Method
                </label>
                <select
                  value={transactionForm.paymentMethod}
                  onChange={(e) => setTransactionForm({ ...transactionForm, paymentMethod: e.target.value as 'cash' | 'mpesa' | 'card' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="cash">Cash</option>
                  <option value="mpesa">M-Pesa</option>
                  <option value="card">Card</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount
                </label>
                <input
                  type="number"
                  value={transactionForm.amount}
                  onChange={(e) => setTransactionForm({ ...transactionForm, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent keyboard-decimal touch-manipulation"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  autoComplete="off"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={transactionForm.description}
                  onChange={(e) => setTransactionForm({ ...transactionForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
                  rows={3}
                  placeholder="Enter transaction description..."
                  required
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  onClick={() => setShowTransactionModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleTransaction}
                  disabled={!transactionForm.amount || !transactionForm.description}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Add Transaction
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Session Details Modal */}
      {showSessionDetails && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-4xl w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Session Details</h3>
              <button
                onClick={() => setShowSessionDetails(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Session Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Session ID</label>
                  <p className="text-gray-900">{showSessionDetails.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Status</label>
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    showSessionDetails.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    {showSessionDetails.isActive ? 'Active' : 'Closed'}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Start Time</label>
                  <p className="text-gray-900">{showSessionDetails.startTime.toLocaleString()}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">End Time</label>
                  <p className="text-gray-900">
                    {showSessionDetails.endTime ? showSessionDetails.endTime.toLocaleString() : 'Active'}
                  </p>
                </div>
              </div>

              {/* Entries */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-3">Transaction Entries</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Method</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {showSessionDetails.entries.map((entry) => (
                        <tr key={entry.id}>
                          <td className="px-4 py-2 text-sm text-gray-900">
                            {entry.timestamp.toLocaleTimeString()}
                          </td>
                          <td className="px-4 py-2 text-sm">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${
                              entry.type === 'sale' ? 'bg-green-100 text-green-800' :
                              entry.type === 'expense' ? 'bg-red-100 text-red-800' :
                              entry.type === 'deposit' ? 'bg-blue-100 text-blue-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {entry.type}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900 capitalize">
                            {entry.paymentMethod}
                          </td>
                          <td className="px-4 py-2 text-sm font-medium">
                            <span className={entry.amount >= 0 ? 'text-green-600' : 'text-red-600'}>
                              {entry.amount >= 0 ? '+' : ''}{formatCurrency(entry.amount)}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900">
                            {entry.description}
                          </td>
                          <td className="px-4 py-2 text-sm font-medium text-gray-900">
                            {formatCurrency(entry.runningBalance)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}