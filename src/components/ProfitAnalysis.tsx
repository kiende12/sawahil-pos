import React, { useState, useEffect } from 'react';
import { TrendingUp, DollarSign, PieChart, Calculator, Plus, Edit, Trash2, Save, X, Users, Percent, Building, RefreshCw, Download, Wifi, WifiOff } from 'lucide-react';
import { ProfitAnalysisService, BusinessExpense, TaxSettings } from '../utils/profitAnalysis';
import { SupabaseService } from '../services/supabaseService';
import { formatCurrency } from '../utils/calculations';
import { ExcelExportService } from '../utils/excelExport';
import { AuditLogger } from '../utils/auditLogger';

interface ProfitAnalysisProps {
  transactions: any[];
  currentUser?: any;
}

interface Partner {
  id: string;
  name: string;
  percentage: number;
  isActive: boolean;
  createdAt: string;
  notes?: string;
}

export default function ProfitAnalysis({ transactions, currentUser }: ProfitAnalysisProps) {
  const [profitService] = useState(() => ProfitAnalysisService.getInstance());
  const [auditLogger] = useState(() => AuditLogger.getInstance());
  const [activeTab, setActiveTab] = useState<'analysis' | 'expenses' | 'partners' | 'tax'>('analysis');
  const [dateRange, setDateRange] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  });
  
  // Data states
  const [profitAnalysis, setProfitAnalysis] = useState<any>(null);
  const [businessExpenses, setBusinessExpenses] = useState<BusinessExpense[]>([]);
  const [taxSettings, setTaxSettings] = useState<TaxSettings | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  // Form states
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [showPartnerForm, setShowPartnerForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<BusinessExpense | null>(null);
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);

  const [expenseForm, setExpenseForm] = useState({
    name: '',
    amount: 0,
    frequency: 'monthly' as BusinessExpense['frequency'],
    category: 'other' as BusinessExpense['category'],
    notes: ''
  });

  const [partnerForm, setPartnerForm] = useState({
    name: '',
    notes: ''
  });

  const [taxForm, setTaxForm] = useState({
    turnoverTaxRate: 1.5,
    vatRates: { standard: 16, reduced: 8, zero: 0 },
    turnoverTaxThreshold: 1000000,
    isVatRegistered: true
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
    loadData();
  }, [dateRange]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Load all data in parallel
      const [expenses, settings, partnersData, analysis] = await Promise.all([
        profitService.getBusinessExpenses(),
        profitService.getTaxSettings(),
        profitService.getPartners(),
        profitService.calculateProfitAnalysis(
          new Date(dateRange.startDate),
          new Date(dateRange.endDate)
        )
      ]);

      setBusinessExpenses(expenses);
      setTaxSettings(settings);
      setPartners(partnersData);
      setProfitAnalysis(analysis);
      setLastSyncTime(new Date());

      // Update tax form with loaded settings
      if (settings) {
        setTaxForm({
          turnoverTaxRate: settings.turnoverTaxRate,
          vatRates: settings.vatRates,
          turnoverTaxThreshold: settings.turnoverTaxThreshold,
          isVatRegistered: settings.isVatRegistered
        });
      }
    } catch (error) {
      console.error('Failed to load profit analysis data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualRefresh = async () => {
    if (!isOnline) {
      alert('Cannot refresh while offline. Please check your internet connection.');
      return;
    }

    await loadData();
    alert('Profit analysis data refreshed successfully!');
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const newExpense = await profitService.addBusinessExpense({
      name: expenseForm.name,
      amount: expenseForm.amount,
      frequency: expenseForm.frequency,
      category: expenseForm.category,
      isActive: true,
      notes: expenseForm.notes
    });

    if (newExpense) {
      setBusinessExpenses([newExpense, ...businessExpenses]);
      
      // Log audit trail
      if (currentUser) {
        auditLogger.logAction(
          currentUser,
          'create',
          'expense',
          newExpense.id,
          newExpense.name,
          []
        );
      }
      
      resetExpenseForm();
      setShowExpenseForm(false);
      await loadData(); // Refresh analysis
    }
  };

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const activePartners = partners.filter(p => p.isActive);
    const newPartnerPercentage = 100 / (activePartners.length + 1); // Equal shares
    
    const newPartner: Partner = {
      id: crypto.randomUUID(),
      name: partnerForm.name,
      percentage: newPartnerPercentage,
      isActive: true,
      createdAt: new Date().toISOString(),
      notes: partnerForm.notes
    };

    // Update all existing active partners to have equal shares
    const updatedPartners = partners.map(partner => ({
      ...partner,
      percentage: partner.isActive ? newPartnerPercentage : partner.percentage
    }));

    // Add new partner
    const allPartners = [...updatedPartners, newPartner];
    
    const success = await profitService.savePartners(allPartners);
    if (success) {
      setPartners(allPartners);
      
      // Log audit trail
      if (currentUser) {
        auditLogger.logAction(
          currentUser,
          'create',
          'partner',
          newPartner.id,
          newPartner.name,
          []
        );
      }
      
      resetPartnerForm();
      setShowPartnerForm(false);
      await loadData(); // Refresh analysis
    }
  };

  const handleRemovePartner = async (partnerId: string) => {
    if (!confirm('Are you sure you want to remove this partner?')) return;

    const partnerToRemove = partners.find(p => p.id === partnerId);
    const updatedPartners = partners.filter(p => p.id !== partnerId);
    
    // Recalculate equal shares for remaining active partners
    const activePartners = updatedPartners.filter(p => p.isActive);
    const newPercentage = activePartners.length > 0 ? 100 / activePartners.length : 0;
    
    const rebalancedPartners = updatedPartners.map(partner => ({
      ...partner,
      percentage: partner.isActive ? newPercentage : partner.percentage
    }));

    const success = await profitService.savePartners(rebalancedPartners);
    if (success) {
      setPartners(rebalancedPartners);
      
      // Log audit trail
      if (currentUser && partnerToRemove) {
        auditLogger.logAction(
          currentUser,
          'delete',
          'partner',
          partnerId,
          partnerToRemove.name,
          []
        );
      }
      
      await loadData(); // Refresh analysis
    }
  };

  const handleTogglePartnerStatus = async (partnerId: string) => {
    const partner = partners.find(p => p.id === partnerId);
    if (!partner) return;

    const updatedPartners = partners.map(p => 
      p.id === partnerId ? { ...p, isActive: !p.isActive } : p
    );

    // Recalculate equal shares for active partners
    const activePartners = updatedPartners.filter(p => p.isActive);
    const newPercentage = activePartners.length > 0 ? 100 / activePartners.length : 0;
    
    const rebalancedPartners = updatedPartners.map(p => ({
      ...p,
      percentage: p.isActive ? newPercentage : 0
    }));

    const success = await profitService.savePartners(rebalancedPartners);
    if (success) {
      setPartners(rebalancedPartners);
      
      // Log audit trail
      if (currentUser) {
        auditLogger.logAction(
          currentUser,
          'update',
          'partner',
          partnerId,
          partner.name,
          [{
            field: 'isActive',
            fieldLabel: 'Active Status',
            oldValue: partner.isActive ? 'Active' : 'Inactive',
            newValue: !partner.isActive ? 'Active' : 'Inactive',
            changeType: 'modified'
          }]
        );
      }
      
      await loadData(); // Refresh analysis
    }
  };

  const handleSaveTaxSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const updatedSettings = {
      ...taxSettings,
      ...taxForm
    };

    const success = await profitService.updateTaxSettings(updatedSettings);
    if (success) {
      setTaxSettings(updatedSettings);
      
      // Log audit trail
      if (currentUser) {
        auditLogger.logAction(
          currentUser,
          'update',
          'settings',
          'tax_settings',
          'Tax Settings',
          []
        );
      }
      
      await loadData(); // Refresh analysis
      alert('Tax settings updated successfully!');
    }
  };

  const resetExpenseForm = () => {
    setExpenseForm({
      name: '',
      amount: 0,
      frequency: 'monthly',
      category: 'other',
      notes: ''
    });
    setEditingExpense(null);
  };

  const resetPartnerForm = () => {
    setPartnerForm({
      name: '',
      notes: ''
    });
    setEditingPartner(null);
  };

  const exportProfitReport = () => {
    if (!profitAnalysis) {
      alert('No profit analysis data available to export.');
      return;
    }

    const activePartners = partners.filter(p => p.isActive);
    const finalProfitAfterTax = profitAnalysis.netProfit - profitAnalysis.taxes.totalTaxLiability;
    const partnerShareAmount = finalProfitAfterTax * (profitAnalysis.partnerShares?.totalPartnerShare || 0) / 100;
    const ownerProfit = finalProfitAfterTax - partnerShareAmount;

    const reportData = [
      ['SAWAHIL POS - PROFIT ANALYSIS REPORT'],
      ['Period', `${new Date(dateRange.startDate).toLocaleDateString()} to ${new Date(dateRange.endDate).toLocaleDateString()}`],
      ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
      [''],
      
      // Revenue Summary
      ['REVENUE SUMMARY'],
      ['Total Sales', profitAnalysis.revenue.totalSales.toFixed(2)],
      ['Total Cost of Goods', profitAnalysis.revenue.totalCost.toFixed(2)],
      ['Gross Profit', profitAnalysis.revenue.grossProfit.toFixed(2)],
      ['Gross Profit Margin (%)', profitAnalysis.revenue.grossProfitMargin.toFixed(2)],
      [''],
      
      // Expenses
      ['BUSINESS EXPENSES'],
      ['Total Monthly Expenses', profitAnalysis.expenses.totalExpenses.toFixed(2)],
      ...Object.entries(profitAnalysis.expenses.breakdown).map(([category, amount]) => [
        `${category.charAt(0).toUpperCase() + category.slice(1)} Expenses`,
        (amount as number).toFixed(2)
      ]),
      [''],
      
      // Taxes
      ['TAX CALCULATIONS'],
      ['VAT Collected', profitAnalysis.taxes.vatCollected.toFixed(2)],
      ['VAT Payable', profitAnalysis.taxes.vatPayable.toFixed(2)],
      ['Turnover Tax', profitAnalysis.taxes.turnoverTax.toFixed(2)],
      ['Total Tax Liability', profitAnalysis.taxes.totalTaxLiability.toFixed(2)],
      [''],
      
      // Profit Distribution
      ['PROFIT DISTRIBUTION'],
      ['Net Profit (Before Tax)', profitAnalysis.netProfit.toFixed(2)],
      ['Final Profit (After Tax)', finalProfitAfterTax.toFixed(2)],
      ['Total Partner Share', partnerShareAmount.toFixed(2)],
      ['Owner Remaining Profit', ownerProfit.toFixed(2)],
      [''],
      
      // Individual Partner Shares
      ['INDIVIDUAL PARTNER SHARES'],
      ['Partner Name', 'Share Percentage (%)', 'Share Amount (KSh)', 'Status'],
      ...activePartners.map(partner => [
        partner.name,
        partner.percentage.toFixed(2),
        ((finalProfitAfterTax * partner.percentage) / 100).toFixed(2),
        partner.isActive ? 'Active' : 'Inactive'
      ]),
      [''],
      
      // KPIs
      ['KEY PERFORMANCE INDICATORS'],
      ['Average Transaction Value', profitAnalysis.kpis.averageTransactionValue.toFixed(2)],
      ['Transaction Count', profitAnalysis.kpis.transactionCount.toString()],
      ['Stock Turnover Ratio', profitAnalysis.kpis.stockTurnoverRatio.toFixed(2)],
      ['Return on Investment (%)', profitAnalysis.kpis.returnOnInvestment.toFixed(2)],
      ['Expense Ratio (%)', profitAnalysis.kpis.expenseRatio.toFixed(2)],
      ['Tax Burden (%)', profitAnalysis.kpis.taxBurden.toFixed(2)]
    ];

    ExcelExportService.downloadExcel(reportData, `profit_analysis_${dateRange.startDate}_to_${dateRange.endDate}`);
  };

  // Calculate partner shares for display
  const calculatePartnerShares = () => {
    if (!profitAnalysis || partners.length === 0) return [];

    const finalProfitAfterTax = profitAnalysis.netProfit - profitAnalysis.taxes.totalTaxLiability;
    const activePartners = partners.filter(p => p.isActive);
    
    return activePartners.map(partner => ({
      partner,
      shareAmount: (finalProfitAfterTax * partner.percentage) / 100,
      percentage: partner.percentage
    }));
  };

  const partnerShares = calculatePartnerShares();
  const totalPartnerShareAmount = partnerShares.reduce((sum, share) => sum + share.shareAmount, 0);
  const finalProfitAfterTax = profitAnalysis ? profitAnalysis.netProfit - profitAnalysis.taxes.totalTaxLiability : 0;
  const ownerRemainingProfit = finalProfitAfterTax - totalPartnerShareAmount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-xl shadow-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Profit Analysis & Business Intelligence</h1>
            <p className="text-green-100">Comprehensive business profitability and partner share analysis</p>
            <div className="flex items-center mt-2 space-x-2">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-green-300" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-300" />
              )}
              <span className="text-green-100 text-sm">
                {isOnline ? 'Online' : 'Offline'} • 
                {lastSyncTime ? ` Last sync: ${lastSyncTime.toLocaleTimeString()}` : ' Not synced'}
              </span>
            </div>
          </div>
          <div className="text-right">
            {profitAnalysis && (
              <>
                <div className="text-2xl font-bold">{formatCurrency(finalProfitAfterTax)}</div>
                <div className="text-green-100 text-sm">Final Profit (After Tax)</div>
                {partnerShares.length > 0 && (
                  <div className="text-green-200 text-xs mt-1">
                    {partnerShares.length} active partners • Equal shares
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        {/* Tab Navigation */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex space-x-1">
            <button
              onClick={() => setActiveTab('analysis')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
                activeTab === 'analysis'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <TrendingUp className="w-4 h-4 mr-2" />
              Profit Analysis
            </button>
            <button
              onClick={() => setActiveTab('partners')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
                activeTab === 'partners'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Users className="w-4 h-4 mr-2" />
              Partners ({partners.filter(p => p.isActive).length})
            </button>
            <button
              onClick={() => setActiveTab('expenses')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
                activeTab === 'expenses'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <DollarSign className="w-4 h-4 mr-2" />
              Expenses ({businessExpenses.filter(e => e.isActive).length})
            </button>
            <button
              onClick={() => setActiveTab('tax')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
                activeTab === 'tax'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Calculator className="w-4 h-4 mr-2" />
              Tax Settings
            </button>
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={handleManualRefresh}
              disabled={isLoading || !isOnline}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              {isLoading ? 'Loading...' : 'Refresh'}
            </button>
            <button
              onClick={exportProfitReport}
              disabled={!profitAnalysis}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center disabled:opacity-50"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </button>
          </div>
        </div>

        {/* Date Range Selector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={() => setDateRange({
                startDate: new Date().toISOString().split('T')[0],
                endDate: new Date().toISOString().split('T')[0]
              })}
              className="w-full bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 transition-colors"
            >
              Today
            </button>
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
                  Profit analysis data will sync automatically when connection is restored.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Profit Analysis Tab */}
        {activeTab === 'analysis' && profitAnalysis && (
          <div className="space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-lg p-6 text-white">
                <div className="flex items-center">
                  <DollarSign className="w-8 h-8 mr-3" />
                  <div>
                    <p className="text-emerald-100">Total Revenue</p>
                    <p className="text-2xl font-bold">{formatCurrency(profitAnalysis.revenue.totalSales)}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-lg p-6 text-white">
                <div className="flex items-center">
                  <PieChart className="w-8 h-8 mr-3" />
                  <div>
                    <p className="text-red-100">Total Expenses</p>
                    <p className="text-2xl font-bold">{formatCurrency(profitAnalysis.expenses.totalExpenses)}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white">
                <div className="flex items-center">
                  <Calculator className="w-8 h-8 mr-3" />
                  <div>
                    <p className="text-blue-100">Tax Liability</p>
                    <p className="text-2xl font-bold">{formatCurrency(profitAnalysis.taxes.totalTaxLiability)}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-6 text-white">
                <div className="flex items-center">
                  <TrendingUp className="w-8 h-8 mr-3" />
                  <div>
                    <p className="text-purple-100">Final Profit</p>
                    <p className="text-2xl font-bold">{formatCurrency(finalProfitAfterTax)}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Partner Share Distribution */}
            {partnerShares.length > 0 && (
              <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-6">
                <h3 className="text-xl font-bold text-indigo-900 mb-4 flex items-center">
                  <Users className="w-6 h-6 mr-2" />
                  Partner Share Distribution (Equal Shares)
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  {partnerShares.map((share) => (
                    <div key={share.partner.id} className="bg-white rounded-lg p-4 border border-indigo-200 shadow-sm">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-gray-800">{share.partner.name}</h4>
                        <span className="text-sm text-indigo-600 font-medium">
                          {share.percentage.toFixed(1)}%
                        </span>
                      </div>
                      <div className="text-2xl font-bold text-indigo-600">
                        {formatCurrency(share.shareAmount)}
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        Individual Share
                      </div>
                      {share.partner.notes && (
                        <div className="text-xs text-gray-500 mt-2">
                          {share.partner.notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-indigo-200">
                  <div className="text-center">
                    <div className="text-lg font-bold text-indigo-600">
                      {formatCurrency(totalPartnerShareAmount)}
                    </div>
                    <div className="text-sm text-gray-600">Total Partner Share</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-green-600">
                      {formatCurrency(ownerRemainingProfit)}
                    </div>
                    <div className="text-sm text-gray-600">Owner Remaining</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-purple-600">
                      {partnerShares.length} Partners
                    </div>
                    <div className="text-sm text-gray-600">Equal Shares</div>
                  </div>
                </div>
              </div>
            )}

            {/* Detailed Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Revenue Breakdown */}
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Revenue Analysis</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>Gross Sales:</span>
                    <span className="font-medium">{formatCurrency(profitAnalysis.revenue.totalSales)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Cost of Goods:</span>
                    <span className="font-medium text-red-600">-{formatCurrency(profitAnalysis.revenue.totalCost)}</span>
                  </div>
                  <div className="flex justify-between border-t border-gray-200 pt-2">
                    <span className="font-semibold">Gross Profit:</span>
                    <span className="font-bold text-green-600">{formatCurrency(profitAnalysis.revenue.grossProfit)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Gross Margin:</span>
                    <span className="font-medium">{profitAnalysis.revenue.grossProfitMargin.toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              {/* Expense Breakdown */}
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Expense Breakdown</h3>
                <div className="space-y-3">
                  {Object.entries(profitAnalysis.expenses.breakdown).map(([category, amount]) => (
                    <div key={category} className="flex justify-between">
                      <span className="capitalize">{category}:</span>
                      <span className="font-medium text-red-600">{formatCurrency(amount as number)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-gray-200 pt-2">
                    <span className="font-semibold">Total Expenses:</span>
                    <span className="font-bold text-red-600">{formatCurrency(profitAnalysis.expenses.totalExpenses)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Final Profit Calculation */}
            <div className="bg-gradient-to-br from-green-50 to-blue-50 border border-green-200 rounded-xl p-6">
              <h3 className="text-xl font-bold text-green-900 mb-4">Final Profit Calculation</h3>
              <div className="space-y-3">
                <div className="flex justify-between text-lg">
                  <span>Gross Profit:</span>
                  <span className="font-bold text-green-600">{formatCurrency(profitAnalysis.revenue.grossProfit)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Less: Business Expenses:</span>
                  <span className="font-medium text-red-600">-{formatCurrency(profitAnalysis.expenses.totalExpenses)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Net Profit (Before Tax):</span>
                  <span className="font-bold">{formatCurrency(profitAnalysis.netProfit)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Less: Tax Liability:</span>
                  <span className="font-medium text-red-600">-{formatCurrency(profitAnalysis.taxes.totalTaxLiability)}</span>
                </div>
                <div className="flex justify-between border-t border-green-300 pt-3 text-xl">
                  <span className="font-bold text-green-800">Final Profit (After Tax):</span>
                  <span className="font-bold text-green-600">{formatCurrency(finalProfitAfterTax)}</span>
                </div>
                
                {partnerShares.length > 0 && (
                  <>
                    <div className="flex justify-between border-t border-purple-300 pt-3">
                      <span className="font-semibold text-purple-800">Total Partner Share:</span>
                      <span className="font-bold text-purple-600">{formatCurrency(totalPartnerShareAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="font-semibold text-blue-800">Owner Remaining:</span>
                      <span className="font-bold text-blue-600">{formatCurrency(ownerRemainingProfit)}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Partners Tab */}
        {activeTab === 'partners' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-800">Business Partners (Equal Shares)</h3>
              <button
                onClick={() => setShowPartnerForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Partner
              </button>
            </div>

            {partners.length > 0 && (
              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-medium text-blue-800 mb-2">Equal Share System</h4>
                <p className="text-blue-700 text-sm">
                  All active partners receive equal shares of the profit. When you add or remove partners, 
                  the system automatically recalculates to maintain equal distribution.
                </p>
                <div className="mt-2 text-blue-600 text-sm">
                  <strong>Current Share per Partner:</strong> {partners.filter(p => p.isActive).length > 0 ? 
                    (100 / partners.filter(p => p.isActive).length).toFixed(1) : 0}%
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Partner Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Share Percentage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Current Share Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Added Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {partners.map((partner) => {
                    const shareAmount = finalProfitAfterTax > 0 ? (finalProfitAfterTax * partner.percentage) / 100 : 0;
                    
                    return (
                      <tr key={partner.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{partner.name}</div>
                            {partner.notes && (
                              <div className="text-sm text-gray-500">{partner.notes}</div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Percent className="w-4 h-4 text-gray-400 mr-1" />
                            <span className="text-sm font-medium text-gray-900">
                              {partner.percentage.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">
                          {formatCurrency(shareAmount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            partner.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {partner.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {new Date(partner.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleTogglePartnerStatus(partner.id)}
                              className={`${
                                partner.isActive ? 'text-red-600 hover:text-red-900' : 'text-green-600 hover:text-green-900'
                              }`}
                              title={partner.isActive ? 'Deactivate Partner' : 'Activate Partner'}
                            >
                              {partner.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                              onClick={() => handleRemovePartner(partner.id)}
                              className="text-red-600 hover:text-red-900"
                              title="Remove Partner"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {partners.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No partners added yet. Add partners to see profit distribution.</p>
              </div>
            )}
          </div>
        )}

        {/* Expenses Tab */}
        {activeTab === 'expenses' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-800">Business Expenses</h3>
              <button
                onClick={() => setShowExpenseForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Expense
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Expense Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Frequency
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Monthly Impact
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
                  {businessExpenses.map((expense) => {
                    let monthlyAmount = 0;
                    switch (expense.frequency) {
                      case 'daily': monthlyAmount = expense.amount * 30; break;
                      case 'weekly': monthlyAmount = expense.amount * 4.33; break;
                      case 'monthly': monthlyAmount = expense.amount; break;
                      case 'yearly': monthlyAmount = expense.amount / 12; break;
                    }

                    return (
                      <tr key={expense.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">{expense.name}</div>
                            {expense.notes && (
                              <div className="text-sm text-gray-500">{expense.notes}</div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {formatCurrency(expense.amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 capitalize">
                            {expense.frequency}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800 capitalize">
                            {expense.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-600">
                          {formatCurrency(monthlyAmount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            expense.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {expense.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <button
                              onClick={() => {
                                setExpenseForm({
                                  name: expense.name,
                                  amount: expense.amount,
                                  frequency: expense.frequency,
                                  category: expense.category,
                                  notes: expense.notes || ''
                                });
                                setEditingExpense(expense);
                                setShowExpenseForm(true);
                              }}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm('Are you sure you want to delete this expense?')) {
                                  const success = await profitService.deleteBusinessExpense(expense.id);
                                  if (success) {
                                    setBusinessExpenses(businessExpenses.filter(e => e.id !== expense.id));
                                    await loadData();
                                  }
                                }
                              }}
                              className="text-red-600 hover:text-red-900"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {businessExpenses.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <DollarSign className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No business expenses added yet.</p>
              </div>
            )}
          </div>
        )}

        {/* Tax Settings Tab */}
        {activeTab === 'tax' && (
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-6">Tax Configuration</h3>
            
            <form onSubmit={handleSaveTaxSettings} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Turnover Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    value={taxForm.turnoverTaxRate}
                    onChange={(e) => setTaxForm({ ...taxForm, turnoverTaxRate: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                    max="100"
                    step="0.1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Turnover Tax Threshold (KSh)
                  </label>
                  <input
                    type="number"
                    value={taxForm.turnoverTaxThreshold}
                    onChange={(e) => setTaxForm({ ...taxForm, turnoverTaxThreshold: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={taxForm.isVatRegistered}
                    onChange={(e) => setTaxForm({ ...taxForm, isVatRegistered: e.target.checked })}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <span className="ml-2 text-sm text-gray-700">VAT Registered Business</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Standard VAT Rate (%)
                  </label>
                  <input
                    type="number"
                    value={taxForm.vatRates.standard}
                    onChange={(e) => setTaxForm({ 
                      ...taxForm, 
                      vatRates: { ...taxForm.vatRates, standard: parseFloat(e.target.value) || 0 }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                    max="100"
                    step="0.1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Reduced VAT Rate (%)
                  </label>
                  <input
                    type="number"
                    value={taxForm.vatRates.reduced}
                    onChange={(e) => setTaxForm({ 
                      ...taxForm, 
                      vatRates: { ...taxForm.vatRates, reduced: parseFloat(e.target.value) || 0 }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                    max="100"
                    step="0.1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Zero VAT Rate (%)
                  </label>
                  <input
                    type="number"
                    value={taxForm.vatRates.zero}
                    onChange={(e) => setTaxForm({ 
                      ...taxForm, 
                      vatRates: { ...taxForm.vatRates, zero: parseFloat(e.target.value) || 0 }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                    max="100"
                    step="0.1"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Tax Settings
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Add Expense Modal */}
      {showExpenseForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {editingExpense ? 'Edit Expense' : 'Add Business Expense'}
              </h3>
              <button
                onClick={() => {
                  setShowExpenseForm(false);
                  resetExpenseForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Expense Name *
                </label>
                <input
                  type="text"
                  required
                  value={expenseForm.name}
                  onChange={(e) => setExpenseForm({ ...expenseForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Office Rent"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount (KSh) *
                  </label>
                  <input
                    type="number"
                    required
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                    step="0.01"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Frequency *
                  </label>
                  <select
                    value={expenseForm.frequency}
                    onChange={(e) => setExpenseForm({ ...expenseForm, frequency: e.target.value as BusinessExpense['frequency'] })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category *
                </label>
                <select
                  value={expenseForm.category}
                  onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value as BusinessExpense['category'] })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="rent">Rent</option>
                  <option value="utilities">Utilities</option>
                  <option value="licenses">Licenses</option>
                  <option value="salaries">Salaries</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={expenseForm.notes}
                  onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowExpenseForm(false);
                    resetExpenseForm();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editingExpense ? 'Update Expense' : 'Add Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Partner Modal */}
      {showPartnerForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Add Business Partner</h3>
              <button
                onClick={() => {
                  setShowPartnerForm(false);
                  resetPartnerForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium text-blue-800 mb-2">Equal Share System</h4>
              <p className="text-blue-700 text-sm">
                All partners receive equal shares. Adding this partner will automatically 
                recalculate shares for all active partners.
              </p>
              <div className="mt-2 text-blue-600 text-sm">
                <strong>New share per partner:</strong> {
                  partners.filter(p => p.isActive).length > 0 ? 
                    (100 / (partners.filter(p => p.isActive).length + 1)).toFixed(1) : 100
                }%
              </div>
            </div>

            <form onSubmit={handleAddPartner} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Partner Name *
                </label>
                <input
                  type="text"
                  required
                  value={partnerForm.name}
                  onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter partner's full name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={partnerForm.notes}
                  onChange={(e) => setPartnerForm({ ...partnerForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Additional notes about this partner..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowPartnerForm(false);
                    resetPartnerForm();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Add Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}