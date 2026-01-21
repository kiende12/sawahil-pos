import { SupabaseService } from '../services/supabaseService';
import { ProfitAnalysis } from '../types';

export interface BusinessExpense {
  id: string;
  name: string;
  amount: number;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  category: 'rent' | 'utilities' | 'licenses' | 'salaries' | 'other';
  isActive: boolean;
  notes?: string;
}

export interface TaxSettings {
  id: string;
  turnoverTaxRate: number;
  vatRates: {
    zero: number;
    reduced: number;
    standard: number;
  };
  turnoverTaxThreshold: number;
  isVatRegistered: boolean;
  partnerSharePercentage: number;
  metadata?: {
    partners?: Array<{
      id: string;
      name: string;
      percentage: number;
      isActive: boolean;
      createdAt: string;
      notes?: string;
    }>;
  };
}

export class ProfitAnalysisService {
  private static instance: ProfitAnalysisService;
  private partnersCache: Array<{
    id: string;
    name: string;
    percentage: number;
    isActive: boolean;
    createdAt: string;
    notes?: string;
  }> = [];

  private constructor() {}

  static getInstance(): ProfitAnalysisService {
    if (!ProfitAnalysisService.instance) {
      ProfitAnalysisService.instance = new ProfitAnalysisService();
    }
    return ProfitAnalysisService.instance;
  }

  async getBusinessExpenses(): Promise<BusinessExpense[]> {
    try {
      const expenses = await SupabaseService.getBusinessExpenses();
      return expenses;
    } catch (error) {
      console.error('Error fetching business expenses:', error);
      return [];
    }
  }

  async addBusinessExpense(expense: Omit<BusinessExpense, 'id'>): Promise<BusinessExpense | null> {
    try {
      const newExpense = await SupabaseService.createBusinessExpense(expense);
      return newExpense;
    } catch (error) {
      console.error('Error adding business expense:', error);
      return null;
    }
  }

  async updateBusinessExpense(id: string, updates: Partial<BusinessExpense>): Promise<boolean> {
    try {
      await SupabaseService.updateBusinessExpense(id, updates);
      return true;
    } catch (error) {
      console.error('Error updating business expense:', error);
      return false;
    }
  }

  async deleteBusinessExpense(id: string): Promise<boolean> {
    try {
      await SupabaseService.deleteBusinessExpense(id);
      return true;
    } catch (error) {
      console.error('Error deleting business expense:', error);
      return false;
    }
  }

  async getTaxSettings(): Promise<TaxSettings | null> {
    try {
      const settings = await SupabaseService.getTaxSettings();
      return settings;
    } catch (error) {
      console.error('Error fetching tax settings:', error);
      return null;
    }
  }

  async updateTaxSettings(settings: Partial<TaxSettings>): Promise<boolean> {
    try {
      // Ensure partners are preserved in metadata
      if (settings.metadata?.partners) {
        this.partnersCache = settings.metadata.partners;
        // Also save to localStorage for immediate access
        localStorage.setItem('business_partners', JSON.stringify(settings.metadata.partners));
      }
      
      await SupabaseService.saveTaxSettings(settings);
      
      // Save to localStorage as backup
      localStorage.setItem('tax_settings', JSON.stringify(settings));
      
      return true;
    } catch (error) {
      console.error('Error updating tax settings:', error);
      return false;
    }
  }

  async getPartners(): Promise<Array<{
    id: string;
    name: string;
    percentage: number;
    isActive: boolean;
    createdAt: string;
    notes?: string;
  }>> {
    try {
      const taxSettings = await this.getTaxSettings();
      if (taxSettings?.metadata?.partners) {
        this.partnersCache = taxSettings.metadata.partners;
        return taxSettings.metadata.partners;
      }
      
      // Fallback to localStorage
      const stored = localStorage.getItem('business_partners');
      if (stored) {
        const partners = JSON.parse(stored);
        this.partnersCache = partners;
        return partners;
      }
      
      return [];
    } catch (error) {
      console.error('Error fetching partners:', error);
      return this.partnersCache;
    }
  }

  async savePartners(partners: Array<{
    id: string;
    name: string;
    percentage: number;
    isActive: boolean;
    createdAt: string;
    notes?: string;
  }>): Promise<boolean> {
    try {
      // Get current tax settings
      const currentSettings = await this.getTaxSettings();
      if (!currentSettings) {
        throw new Error('Tax settings not found');
      }

      // Calculate total partner percentage
      const totalPartnerPercentage = partners
        .filter(p => p.isActive)
        .reduce((sum, p) => sum + p.percentage, 0);

      // Update tax settings with partners and total percentage
      const updatedSettings = {
        ...currentSettings,
        partnerSharePercentage: totalPartnerPercentage,
        metadata: {
          ...currentSettings.metadata,
          partners: partners
        }
      };

      await this.updateTaxSettings(updatedSettings);
      this.partnersCache = partners;
      
      return true;
    } catch (error) {
      console.error('Error saving partners:', error);
      return false;
    }
  }

  calculateMonthlyExpenses(expenses: BusinessExpense[]): number {
    return expenses
      .filter(expense => expense.isActive)
      .reduce((total, expense) => {
        let monthlyAmount = 0;
        switch (expense.frequency) {
          case 'daily':
            monthlyAmount = expense.amount * 30;
            break;
          case 'weekly':
            monthlyAmount = expense.amount * 4.33;
            break;
          case 'monthly':
            monthlyAmount = expense.amount;
            break;
          case 'yearly':
            monthlyAmount = expense.amount / 12;
            break;
        }
        return total + monthlyAmount;
      }, 0);
  }

  calculateYearlyExpenses(expenses: BusinessExpense[]): number {
    return expenses
      .filter(expense => expense.isActive)
      .reduce((total, expense) => {
        let yearlyAmount = 0;
        switch (expense.frequency) {
          case 'daily':
            yearlyAmount = expense.amount * 365;
            break;
          case 'weekly':
            yearlyAmount = expense.amount * 52;
            break;
          case 'monthly':
            yearlyAmount = expense.amount * 12;
            break;
          case 'yearly':
            yearlyAmount = expense.amount;
            break;
        }
        return total + yearlyAmount;
      }, 0);
  }

  calculateExpenseBreakdown(expenses: BusinessExpense[]): { category: string; amount: number; percentage: number }[] {
    const totalExpenses = this.calculateMonthlyExpenses(expenses);
    const categoryTotals: Record<string, number> = {};

    expenses
      .filter(expense => expense.isActive)
      .forEach(expense => {
        let monthlyAmount = 0;
        switch (expense.frequency) {
          case 'daily':
            monthlyAmount = expense.amount * 30;
            break;
          case 'weekly':
            monthlyAmount = expense.amount * 4.33;
            break;
          case 'monthly':
            monthlyAmount = expense.amount;
            break;
          case 'yearly':
            monthlyAmount = expense.amount / 12;
            break;
        }
        categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + monthlyAmount;
      });

    return Object.entries(categoryTotals).map(([category, amount]) => ({
      category: category.charAt(0).toUpperCase() + category.slice(1),
      amount,
      percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0
    }));
  }

  calculateTaxLiability(revenue: number, taxSettings: TaxSettings): number {
    // Turnover tax is charged on total revenue if threshold is reached
    let turnoverTax = 0;
    if (revenue >= taxSettings.turnoverTaxThreshold) {
      turnoverTax = revenue * (taxSettings.turnoverTaxRate / 100);
    }
    
    // VAT calculation - only if VAT registered and rates are set
    let vatLiability = 0;
    if (taxSettings.isVatRegistered && taxSettings.vatRates.standard > 0) {
      vatLiability = revenue * (taxSettings.vatRates.standard / 100);
    }
    
    return turnoverTax + vatLiability;
  }

  async calculateProfitAnalysis(
    startDate: Date,
    endDate: Date
  ): Promise<ProfitAnalysis | null> {
    try {
      // Get transactions for the period
      const transactions = await SupabaseService.getTransactionsByDateRange(startDate, endDate);
      
      // Get business expenses and tax settings
      const [expenses, taxSettings] = await Promise.all([
        this.getBusinessExpenses(),
        this.getTaxSettings()
      ]);

      if (!taxSettings) {
        console.error('Tax settings not found');
        return null;
      }

      // Calculate totals from transactions
      const totalRevenue = transactions.reduce((sum, t) => sum + t.total, 0);
      const totalCost = transactions.reduce((sum, t) => sum + (t.totalCost || 0), 0);
      const grossProfit = totalRevenue - totalCost;
      const grossProfitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

      // Calculate period expenses (assuming monthly for now)
      const totalExpenses = this.calculateMonthlyExpenses(expenses);
      const netProfit = grossProfit - totalExpenses;
      const netProfitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

      // Calculate tax liability
      // VAT calculations - only if VAT registered and rates are set
      const vatCollected = taxSettings.isVatRegistered && taxSettings.vatRates.standard > 0 
        ? totalRevenue * (taxSettings.vatRates.standard / 100) 
        : 0;
      const vatPayable = vatCollected; // Simplified - should subtract input VAT
      
      // Turnover tax - charged on total revenue if threshold is reached
      const turnoverTax = totalRevenue >= taxSettings.turnoverTaxThreshold 
        ? totalRevenue * (taxSettings.turnoverTaxRate / 100) 
        : 0;
        
      const totalTaxLiability = vatPayable + turnoverTax;

      // Calculate partner and owner shares
      const profitAfterTax = netProfit - totalTaxLiability;
      
      // Get active partners for equal share calculation
      const partners = await this.getPartners();
      const activePartners = partners.filter(p => p.isActive);
      
      // Calculate equal shares
      const equalShares = this.calculateEqualPartnerShares(profitAfterTax, activePartners.length);
      const finalProfit = equalShares.ownerRemaining;

      // Get expense breakdown
      const expenseBreakdown = this.calculateExpenseBreakdown(expenses);
      const expenseBreakdownObj = expenseBreakdown.reduce((acc, item) => {
        acc[item.category.toLowerCase()] = item.amount;
        return acc;
      }, {} as Record<string, number>);

      // Calculate KPIs
      const transactionCount = transactions.length;
      const averageTransactionValue = transactionCount > 0 ? totalRevenue / transactionCount : 0;
      const averageProfitPerTransaction = transactionCount > 0 ? grossProfit / transactionCount : 0;
      const stockTurnoverRatio = totalCost > 0 ? totalRevenue / totalCost : 0;
      const returnOnInvestment = totalCost > 0 ? (grossProfit / totalCost) * 100 : 0;
      const expenseRatio = totalRevenue > 0 ? (totalExpenses / totalRevenue) * 100 : 0;
      const taxBurden = totalRevenue > 0 ? (totalTaxLiability / totalRevenue) * 100 : 0;
      const breakEvenPoint = grossProfitMargin > 0 ? totalExpenses / (grossProfitMargin / 100) : 0;

      // Calculate additional KPIs
      const totalItems = transactions.reduce((sum, t) => sum + t.items.reduce((itemSum, item) => itemSum + item.quantity, 0), 0);
      const averageItemsPerTransaction = transactionCount > 0 ? totalItems / transactionCount : 0;
      
      // Inventory turnover (simplified - using current stock value)
      const currentStockValue = await this.calculateCurrentStockValue();
      const inventoryTurnoverRatio = currentStockValue > 0 ? totalCost / currentStockValue : 0;
      const inventoryTurnoverDays = inventoryTurnoverRatio > 0 ? 365 / inventoryTurnoverRatio : 0;
      
      // Cash flow ratio (simplified)
      const cashFlowRatio = totalExpenses > 0 ? (grossProfit - totalExpenses) / totalExpenses : 0;
      
      // Operating margin
      const operatingMargin = totalRevenue > 0 ? ((grossProfit - totalExpenses) / totalRevenue) * 100 : 0;
      
      // Asset turnover (using stock value as proxy for assets)
      const assetTurnoverRatio = currentStockValue > 0 ? totalRevenue / currentStockValue : 0;
      
      // Customer metrics (simplified calculations)
      const uniqueCustomers = this.estimateUniqueCustomers(transactions);
      const averageOrderValue = uniqueCustomers > 0 ? totalRevenue / uniqueCustomers : averageTransactionValue;
      const customerRetentionRate = this.calculateCustomerRetentionRate(transactions);
      
      // Employee productivity (revenue per employee - simplified)
      const employeeCount = await this.getActiveEmployeeCount();
      const employeeProductivity = employeeCount > 0 ? totalRevenue / employeeCount : 0;
      
      // Seasonality index (current period vs average)
      const seasonalityIndex = await this.calculateSeasonalityIndex(startDate, endDate, totalRevenue);
      
      // Revenue growth rate (compared to previous period)
      const revenueGrowthRate = await this.calculateRevenueGrowthRate(startDate, endDate, totalRevenue);
      
      // Price elasticity (simplified)
      const priceElasticity = this.calculatePriceElasticity(transactions);
      
      // Competitive metrics (estimated)
      const marketShare = this.estimateMarketShare(totalRevenue);
      const competitivePosition = this.calculateCompetitivePosition(grossProfitMargin, stockTurnoverRatio);

      return {
        period: {
          startDate,
          endDate
        },
        revenue: {
          totalSales: totalRevenue,
          totalCost,
          grossProfit,
          grossProfitMargin
        },
        expenses: {
          totalExpenses,
          breakdown: expenseBreakdownObj
        },
        taxes: {
          vatCollected,
          vatPayable,
          turnoverTax,
          totalTaxLiability
        },
        netProfit,
        netProfitMargin,
        partnerShares: activePartners.length > 0 ? {
          totalPartnerShare: equalShares.totalPartnerShare,
          individualShares: activePartners.map(partner => ({
            partner,
            amount: equalShares.sharePerPartner,
            percentage: 100 / activePartners.length
          }))
        } : undefined,
        finalProfit,
        kpis: {
          transactionCount,
          averageTransactionValue,
          averageProfitPerTransaction,
          stockTurnoverRatio,
          returnOnInvestment,
          expenseRatio,
          taxBurden,
          breakEvenPoint,
          // Enhanced KPIs
          revenueGrowthRate,
          customerAcquisitionCost: this.calculateCustomerAcquisitionCost(totalExpenses, uniqueCustomers),
          averageItemsPerTransaction,
          inventoryTurnoverDays,
          cashFlowRatio,
          operatingMargin,
          assetTurnoverRatio,
          debtToEquityRatio: 0, // Would need balance sheet data
          currentRatio: 0, // Would need current assets/liabilities
          quickRatio: 0, // Would need liquid assets
          grossMarginTrend: await this.calculateGrossMarginTrend(startDate, endDate),
          salesPerSquareFoot: 0, // Would need store size data
          employeeProductivity,
          customerRetentionRate,
          averageOrderValue,
          conversionRate: this.calculateConversionRate(transactions),
          seasonalityIndex,
          priceElasticity,
          marketShare,
          competitivePosition
        }
      };
    } catch (error) {
      console.error('Error calculating profit analysis:', error);
      return null;
    }
  }

  // Helper methods for new KPIs
  private async calculateCurrentStockValue(): Promise<number> {
    try {
      const products = await SupabaseService.getProducts();
      return products.reduce((sum, product) => sum + (product.price * product.stock), 0);
    } catch (error) {
      console.error('Error calculating stock value:', error);
      return 0;
    }
  }

  private estimateUniqueCustomers(transactions: any[]): number {
    // Simplified estimation - in reality, you'd track customer IDs
    // For now, estimate based on transaction patterns
    const dailyTransactions = transactions.reduce((acc, t) => {
      const date = t.timestamp.toISOString().split('T')[0];
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    // Estimate unique customers as 70% of total transactions (accounting for repeat customers)
    return Math.round(transactions.length * 0.7);
  }

  private calculateCustomerRetentionRate(transactions: any[]): number {
    // Simplified calculation - would need actual customer tracking
    // Estimate based on transaction frequency patterns
    const dailyTransactionCounts = Object.values(
      transactions.reduce((acc, t) => {
        const date = t.timestamp.toISOString().split('T')[0];
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    );
    
    if (dailyTransactionCounts.length === 0) return 0;
    
    const averageDailyTransactions = dailyTransactionCounts.reduce((sum, count) => sum + count, 0) / dailyTransactionCounts.length;
    const consistencyScore = dailyTransactionCounts.filter(count => count >= averageDailyTransactions * 0.8).length / dailyTransactionCounts.length;
    
    return consistencyScore * 100; // Convert to percentage
  }

  private calculateCustomerAcquisitionCost(totalExpenses: number, uniqueCustomers: number): number {
    // Estimate marketing expenses as 10% of total expenses
    const marketingExpenses = totalExpenses * 0.1;
    return uniqueCustomers > 0 ? marketingExpenses / uniqueCustomers : 0;
  }

  private async getActiveEmployeeCount(): Promise<number> {
    try {
      const employees = await SupabaseService.getEmployees();
      return employees.filter(emp => emp.isActive).length;
    } catch (error) {
      console.error('Error getting employee count:', error);
      return 1; // Default to 1 to avoid division by zero
    }
  }

  private async calculateSeasonalityIndex(startDate: Date, endDate: Date, currentRevenue: number): Promise<number> {
    try {
      // Get same period from previous year for comparison
      const previousYearStart = new Date(startDate);
      previousYearStart.setFullYear(previousYearStart.getFullYear() - 1);
      const previousYearEnd = new Date(endDate);
      previousYearEnd.setFullYear(previousYearEnd.getFullYear() - 1);
      
      const previousYearTransactions = await SupabaseService.getTransactionsByDateRange(previousYearStart, previousYearEnd);
      const previousYearRevenue = previousYearTransactions.reduce((sum, t) => sum + t.total, 0);
      
      if (previousYearRevenue === 0) return 100; // No historical data, assume normal
      
      return (currentRevenue / previousYearRevenue) * 100;
    } catch (error) {
      console.error('Error calculating seasonality index:', error);
      return 100; // Default to normal seasonality
    }
  }

  private async calculateRevenueGrowthRate(startDate: Date, endDate: Date, currentRevenue: number): Promise<number> {
    try {
      // Calculate period length in days
      const periodDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      
      // Get previous period of same length
      const previousPeriodEnd = new Date(startDate);
      previousPeriodEnd.setDate(previousPeriodEnd.getDate() - 1);
      const previousPeriodStart = new Date(previousPeriodEnd);
      previousPeriodStart.setDate(previousPeriodStart.getDate() - periodDays);
      
      const previousTransactions = await SupabaseService.getTransactionsByDateRange(previousPeriodStart, previousPeriodEnd);
      const previousRevenue = previousTransactions.reduce((sum, t) => sum + t.total, 0);
      
      if (previousRevenue === 0) return 0;
      
      return ((currentRevenue - previousRevenue) / previousRevenue) * 100;
    } catch (error) {
      console.error('Error calculating revenue growth rate:', error);
      return 0;
    }
  }

  private async calculateGrossMarginTrend(startDate: Date, endDate: Date): Promise<number> {
    try {
      // Get previous period for comparison
      const periodDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      const previousPeriodEnd = new Date(startDate);
      previousPeriodEnd.setDate(previousPeriodEnd.getDate() - 1);
      const previousPeriodStart = new Date(previousPeriodEnd);
      previousPeriodStart.setDate(previousPeriodStart.getDate() - periodDays);
      
      const previousTransactions = await SupabaseService.getTransactionsByDateRange(previousPeriodStart, previousPeriodEnd);
      const previousRevenue = previousTransactions.reduce((sum, t) => sum + t.total, 0);
      const previousCost = previousTransactions.reduce((sum, t) => sum + (t.totalCost || 0), 0);
      const previousMargin = previousRevenue > 0 ? ((previousRevenue - previousCost) / previousRevenue) * 100 : 0;
      
      // Current period margin
      const currentTransactions = await SupabaseService.getTransactionsByDateRange(startDate, endDate);
      const currentRevenue = currentTransactions.reduce((sum, t) => sum + t.total, 0);
      const currentCost = currentTransactions.reduce((sum, t) => sum + (t.totalCost || 0), 0);
      const currentMargin = currentRevenue > 0 ? ((currentRevenue - currentCost) / currentRevenue) * 100 : 0;
      
      return currentMargin - previousMargin; // Positive = improving, negative = declining
    } catch (error) {
      console.error('Error calculating gross margin trend:', error);
      return 0;
    }
  }

  private calculateConversionRate(transactions: any[]): number {
    // Simplified conversion rate - actual implementation would need visitor/session data
    // For now, estimate based on transaction frequency
    const dailyTransactions = transactions.reduce((acc, t) => {
      const date = t.timestamp.toISOString().split('T')[0];
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const averageDailyTransactions = Object.values(dailyTransactions).reduce((sum, count) => sum + count, 0) / Object.keys(dailyTransactions).length;
    
    // Estimate conversion rate based on transaction density (higher density = better conversion)
    return Math.min(averageDailyTransactions * 2, 100); // Cap at 100%
  }

  private calculatePriceElasticity(transactions: any[]): number {
    // Simplified price elasticity calculation
    // Would need historical price and demand data for accurate calculation
    const discountedTransactions = transactions.filter(t => t.totalDiscount && t.totalDiscount > 0);
    const totalDiscountedRevenue = discountedTransactions.reduce((sum, t) => sum + t.total, 0);
    const totalRevenue = transactions.reduce((sum, t) => sum + t.total, 0);
    
    if (totalRevenue === 0) return 0;
    
    const discountSensitivity = (totalDiscountedRevenue / totalRevenue) * 100;
    
    // Higher discount sensitivity suggests higher price elasticity
    return discountSensitivity > 20 ? -1.5 : discountSensitivity > 10 ? -1.0 : -0.5;
  }

  private estimateMarketShare(revenue: number): number {
    // Simplified market share estimation
    // Would need actual market data for accurate calculation
    // For now, provide a placeholder based on revenue size
    if (revenue > 10000000) return 15; // Large operation
    if (revenue > 5000000) return 8;   // Medium operation
    if (revenue > 1000000) return 3;   // Small operation
    return 1; // Very small operation
  }

  private calculateCompetitivePosition(grossMargin: number, stockTurnover: number): number {
    // Competitive position score based on efficiency metrics
    let score = 0;
    
    // Gross margin scoring (0-40 points)
    if (grossMargin > 50) score += 40;
    else if (grossMargin > 40) score += 30;
    else if (grossMargin > 30) score += 20;
    else if (grossMargin > 20) score += 10;
    
    // Stock turnover scoring (0-40 points)
    if (stockTurnover > 12) score += 40; // Monthly turnover
    else if (stockTurnover > 6) score += 30; // Bi-monthly
    else if (stockTurnover > 4) score += 20; // Quarterly
    else if (stockTurnover > 2) score += 10; // Semi-annual
    
    // Efficiency bonus (0-20 points)
    if (grossMargin > 40 && stockTurnover > 8) score += 20;
    else if (grossMargin > 30 && stockTurnover > 6) score += 10;
    
    return score; // Score out of 100
  }

  // Enhanced calculation methods for comprehensive KPIs
  calculateProfitGrowthRate(currentProfit: number, previousProfit: number): number {
    if (previousProfit === 0) return 0;
    return ((currentProfit - previousProfit) / previousProfit) * 100;
  }

  // Enhanced calculation methods for equal partner shares
  calculateEqualPartnerShares(finalProfit: number, activePartners: number): {
    sharePerPartner: number;
    totalPartnerShare: number;
    ownerRemaining: number;
  } {
    if (activePartners === 0) {
      return {
        sharePerPartner: 0,
        totalPartnerShare: 0,
        ownerRemaining: finalProfit
      };
    }

    const sharePerPartner = finalProfit / activePartners;
    const totalPartnerShare = sharePerPartner * activePartners;
    const ownerRemaining = finalProfit - totalPartnerShare;

    return {
      sharePerPartner,
      totalPartnerShare,
      ownerRemaining
    };
  }

  calculateCustomerGrowthRate(currentTransactions: any[], previousTransactions: any[]): number {
    const currentCustomers = Math.round(currentTransactions.length * 0.7);
    const previousCustomers = Math.round(previousTransactions.length * 0.7);
    
    if (previousCustomers === 0) return 0;
    return ((currentCustomers - previousCustomers) / previousCustomers) * 100;
  }

  calculateBrandStrength(retentionRate: number, averageOrderValue: number): number {
    const retentionScore = Math.min(retentionRate, 100);
    const valueScore = Math.min((averageOrderValue / 1000) * 10, 50);
    return Math.min(retentionScore + valueScore, 100);
  }

  calculateCustomerSatisfactionIndex(transactions: any[]): number {
    // Use discount frequency as a proxy for customer satisfaction
    const discountedTransactions = transactions.filter(t => t.totalDiscount && t.totalDiscount > 0);
    const discountRate = transactions.length > 0 ? (discountedTransactions.length / transactions.length) * 100 : 0;
    
    // Lower discount rate suggests higher satisfaction (less need for price adjustments)
    const satisfactionScore = Math.max(100 - discountRate * 2, 60);
    return satisfactionScore;
  }

  calculateRiskAssessmentScore(grossMargin: number, cashFlowRatio: number, debtToEquityRatio: number): number {
    let score = 100;
    
    // Margin risk
    if (grossMargin < 20) score -= 30;
    else if (grossMargin < 30) score -= 15;
    
    // Cash flow risk
    if (cashFlowRatio < 0) score -= 25;
    else if (cashFlowRatio < 0.5) score -= 15;
    
    // Debt risk
    if (debtToEquityRatio > 50) score -= 20;
    else if (debtToEquityRatio > 30) score -= 10;
    
    return Math.max(score, 0);
  }

  calculateProductivityIndex(sales: number, expenses: number, employees: number): number {
    if (employees === 0 || expenses === 0) return 0;
    
    const efficiency = sales / expenses;
    const perEmployee = sales / employees;
    
    // Normalize to a 0-100 scale
    return Math.min((efficiency * perEmployee) / 10000, 100);
  }

  calculateCostEfficiencyRatio(totalCost: number, totalSales: number): number {
    return totalSales > 0 ? (totalCost / totalSales) * 100 : 0;
  }

  // Financial ratio calculations
  calculateDebtToEquityRatio(totalExpenses: number, totalAssets: number): number {
    return totalAssets > 0 ? (totalExpenses / totalAssets) * 100 : 0;
  }

  calculateCurrentRatio(currentAssets: number, currentLiabilities: number): number {
    return currentLiabilities > 0 ? currentAssets / currentLiabilities : 1;
  }

  calculateQuickRatio(liquidAssets: number, currentLiabilities: number): number {
    return currentLiabilities > 0 ? liquidAssets / currentLiabilities : 1;
  }
}

// Export singleton instance
export const profitAnalysisService = ProfitAnalysisService.getInstance();