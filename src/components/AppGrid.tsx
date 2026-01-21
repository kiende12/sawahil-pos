import React from 'react';
import { Store, BarChart3, Package, Users, Truck, Cloud, FileText, History, User2, DollarSign, TrendingUp, Shield, Settings, CreditCard, RotateCcw, HelpCircle } from 'lucide-react';
import { UserRole } from '../types';

interface AppGridProps {
  currentUser: any;
  onAppSelect: (appId: string) => void;
  shopSettings?: any;
}

interface AppItem {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<any>;
  color: string;
  hoverColor: string;
  requiresRole?: string;
}

export default function AppGrid({ currentUser, onAppSelect, shopSettings = {} }: AppGridProps) {
  const apps: AppItem[] = [
    {
      id: 'pos',
      name: 'Point of Sale',
      description: 'Process sales and manage transactions',
      icon: Store,
      color: 'from-blue-500 to-blue-600',
      hoverColor: 'hover:from-blue-600 hover:to-blue-700'
    },
    {
      id: 'dashboard',
      name: 'Dashboard',
      description: 'View business overview and metrics',
      icon: BarChart3,
      color: 'from-purple-500 to-purple-600',
      hoverColor: 'hover:from-purple-600 hover:to-purple-700'
    },
    {
      id: 'inventory',
      name: 'Inventory',
      description: 'View current stock levels',
      icon: Package,
      color: 'from-emerald-500 to-emerald-600',
      hoverColor: 'hover:from-emerald-600 hover:to-emerald-700'
    },
    {
      id: 'products',
      name: 'Product Management',
      description: 'Add, edit, and manage products',
      icon: Settings,
      color: 'from-orange-500 to-orange-600',
      hoverColor: 'hover:from-orange-600 hover:to-orange-700',
      requiresRole: 'manager'
    },
    {
      id: 'users',
      name: 'User Management',
      description: 'Manage system users and permissions',
      icon: Users,
      color: 'from-red-500 to-red-600',
      hoverColor: 'hover:from-red-600 hover:to-red-700',
      requiresRole: 'admin'
    },
    {
      id: 'restock',
      name: 'Restock Orders',
      description: 'Manage suppliers and purchase orders',
      icon: Truck,
      color: 'from-indigo-500 to-indigo-600',
      hoverColor: 'hover:from-indigo-600 hover:to-indigo-700',
      requiresRole: 'manager'
    },
    {
      id: 'sync',
      name: 'Data Sync',
      description: 'Sync data and export reports',
      icon: Cloud,
      color: 'from-cyan-500 to-cyan-600',
      hoverColor: 'hover:from-cyan-600 hover:to-cyan-700',
      requiresRole: 'manager'
    },
    {
      id: 'reports',
      name: 'Sales Reports',
      description: 'Generate detailed sales analytics',
      icon: FileText,
      color: 'from-teal-500 to-teal-600',
      hoverColor: 'hover:from-teal-600 hover:to-teal-700',
      requiresRole: 'manager'
    },
    {
      id: 'profit',
      name: 'Profit Analysis',
      description: 'Analyze business profitability',
      icon: TrendingUp,
      color: 'from-green-500 to-green-600',
      hoverColor: 'hover:from-green-600 hover:to-green-700',
      requiresRole: 'manager'
    },
    {
      id: 'history',
      name: 'Transaction History',
      description: 'View all past transactions',
      icon: History,
      color: 'from-gray-500 to-gray-600',
      hoverColor: 'hover:from-gray-600 hover:to-gray-700'
    },
    {
      id: 'stock',
      name: 'Stock Reports',
      description: 'Detailed inventory reports',
      icon: Package,
      color: 'from-amber-500 to-amber-600',
      hoverColor: 'hover:from-amber-600 hover:to-amber-700',
      requiresRole: 'manager'
    },
    {
      id: 'cash',
      name: 'Cash Drawer',
      description: 'Manage cash drawer sessions',
      icon: DollarSign,
      color: 'from-yellow-500 to-yellow-600',
      hoverColor: 'hover:from-yellow-600 hover:to-yellow-700'
    },
    {
      id: 'audit',
      name: 'Security & Audit',
      description: 'Monitor system security and activities',
      icon: Shield,
      color: 'from-red-500 to-red-600',
      hoverColor: 'hover:from-red-600 hover:to-red-700',
      requiresRole: 'admin'
    },
    {
      id: 'credit',
      name: 'Credit Sales',
      description: 'Manage trusted customers and credit transactions',
      icon: CreditCard,
      color: 'from-teal-500 to-teal-600',
      hoverColor: 'hover:from-teal-600 hover:to-teal-700',
      requiresRole: 'manager'
    },
    {
      id: 'refunds',
      name: 'Refunds & Returns',
      description: 'Process product returns and refunds',
      icon: RotateCcw,
      color: 'from-orange-500 to-orange-600',
      hoverColor: 'hover:from-orange-600 hover:to-orange-700',
      requiresRole: 'manager'
    },
    {
      id: 'hr',
      name: 'Human Resources',
      description: 'Manage employees and HR operations',
      icon: Users,
      color: 'from-indigo-500 to-indigo-600',
      hoverColor: 'hover:from-indigo-600 hover:to-indigo-700',
      requiresRole: 'admin'
    },
    {
      id: 'backup',
      name: 'System Backup',
      description: 'Backup and restore system data',
      icon: Settings,
      color: 'from-slate-500 to-slate-600',
      hoverColor: 'hover:from-slate-600 hover:to-slate-700',
      requiresRole: 'admin'
    },
    {
      id: 'settings',
      name: 'Shop Settings',
      description: 'Configure shop name and details',
      icon: Settings,
      color: 'from-gray-500 to-gray-600',
      hoverColor: 'hover:from-gray-600 hover:to-gray-700',
      requiresRole: 'admin'
    },
    {
      id: 'profile',
      name: 'My Profile',
      description: 'Manage your account settings',
      icon: User2,
      color: 'from-pink-500 to-pink-600',
      hoverColor: 'hover:from-pink-600 hover:to-pink-700'
    },
    {
      id: 'help',
      name: 'Help Center',
      description: 'Complete system guide and documentation',
      icon: HelpCircle,
      color: 'from-indigo-500 to-indigo-600',
      hoverColor: 'hover:from-indigo-600 hover:to-indigo-700'
    }
  ];

  const hasPermission = (requiredRole?: string): boolean => {
    if (!requiredRole || !currentUser) return true;
    
    const roleHierarchy = {
      'cashier': 1,
      'manager': 2,
      'admin': 3
    };
    
    const userLevel = roleHierarchy[currentUser.role as keyof typeof roleHierarchy] || 0;
    const requiredLevel = roleHierarchy[requiredRole as keyof typeof roleHierarchy] || 0;
    
    return userLevel >= requiredLevel;
  };

  const visibleApps = apps.filter(app => 
    !app.requiresRole || hasPermission(app.requiresRole)
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-2xl">
          {shopSettings?.logo ? (
            <img
              src={shopSettings.logo}
              alt="Shop Logo"
              className="w-full h-full object-contain rounded-2xl"
            />
          ) : (
            <span className="text-white font-bold text-2xl tracking-wider">
              {shopSettings?.shopName ? shopSettings.shopName.substring(0, 2).toUpperCase() : '3D'}
            </span>
          )}
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{shopSettings?.shopName || 'Three Dots POS'}</h1>
        <p className="text-gray-600 mb-1">{shopSettings?.shopDescription || 'Professional Point of Sale System'}</p>
        <p className="text-sm text-gray-500">
          Welcome, {currentUser?.firstName} {currentUser?.lastName} • {currentUser?.role}
        </p>
      </div>

      {/* Apps Grid */}
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {visibleApps.map((app) => {
            const Icon = app.icon;
            return (
              <button
                key={app.id}
                onClick={() => onAppSelect(app.id)}
                className={`group relative bg-gradient-to-br ${app.color} ${app.hoverColor} text-white p-6 rounded-2xl shadow-lg transform transition-all duration-300 hover:scale-105 hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-blue-300 touch-manipulation`}
              >
                <div className="text-center">
                  <div className="mb-4">
                    <Icon className="w-12 h-12 mx-auto text-white drop-shadow-lg" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 leading-tight">{app.name}</h3>
                  <p className="text-xs text-white/90 leading-relaxed">
                    {app.description}
                  </p>
                </div>
                
                {/* Hover effect overlay */}
                <div className="absolute inset-0 bg-white/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                
                {/* Subtle glow effect */}
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="max-w-4xl mx-auto mt-12">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-white/20">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div>
              <div className="text-2xl font-bold text-gray-900">{visibleApps.length}</div>
              <div className="text-sm text-gray-600">Available Apps</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600">Online</div>
              <div className="text-sm text-gray-600">System Status</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">Active</div>
              <div className="text-sm text-gray-600">Branch Status</div>
            </div>
            <div>
                {shopSettings?.shopName ? shopSettings.shopName.substring(0, 2).toUpperCase() : 'KH'}
              <div className="text-sm text-gray-600">System Version</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}