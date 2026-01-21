import React, { useState, useEffect } from 'react';
import { Lock, Eye, EyeOff, AlertTriangle, Shield, User, Users, Crown } from 'lucide-react';
import { UserRole } from '../types';
import { SupabaseService } from '../services/supabaseService';

interface PinAuthModalProps {
  isOpen: boolean;
  onSuccess: (user: any) => void;
  onClose: () => void;
}

export default function PinAuthModal({ isOpen, onSuccess, onClose }: PinAuthModalProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [pinCode, setPinCode] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setSelectedRole(null);
      setPinCode('');
      setError('');
      setAttempts(0);
    }
  }, [isOpen]);

  const roles = [
    {
      role: 'admin' as UserRole,
      title: 'Administrator',
      description: 'Full system access',
      icon: Crown,
      color: 'from-purple-500 to-purple-600',
      hoverColor: 'hover:from-purple-600 hover:to-purple-700'
    },
    {
      role: 'manager' as UserRole,
      title: 'Manager',
      description: 'Inventory and reports',
      icon: Users,
      color: 'from-blue-500 to-blue-600',
      hoverColor: 'hover:from-blue-600 hover:to-blue-700'
    },
    {
      role: 'cashier' as UserRole,
      title: 'Cashier',
      description: 'POS operations',
      icon: User,
      color: 'from-green-500 to-green-600',
      hoverColor: 'hover:from-green-600 hover:to-green-700'
    }
  ];

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedRole || !pinCode.trim()) {
      setError('Please select a role and enter your PIN');
      return;
    }

    if (pinCode.length < 4) {
      setError('PIN must be at least 4 digits');
      return;
    }

    setIsAuthenticating(true);
    setError('');

    try {
      // Get users with the selected role and check PIN
      const users = await SupabaseService.getUsersByRole(selectedRole);
      const user = users.find(u => 
        u.pinCode === pinCode && 
        u.isActive && 
        (u.authMethod === 'pin_code' || !u.authMethod)
      );
      
      if (user) {
        // Check if PIN is expired
        if (user.pinExpiresAt && new Date() > user.pinExpiresAt) {
          setError('PIN has expired. Please contact administrator.');
          return;
        }
        
        // Check if account is locked
        if (user.pinLockedUntil && new Date() < user.pinLockedUntil) {
          setError('Account is temporarily locked. Please try again later.');
          return;
        }
        
        // Update last login
        await SupabaseService.updateUserLastLogin(user.id);
        
        // Reset PIN attempts on successful login
        if (user.pinAttempts > 0) {
          await SupabaseService.updateUser(user.id, { pinAttempts: 0 });
        }
        
        // Store successful PIN authentication with expiry (1 hour) - this will be checked on next login
        const authExpiry = new Date();
        authExpiry.setHours(authExpiry.getHours() + 1);
        localStorage.setItem('lastPinAuth', JSON.stringify({
          userId: user.id,
          role: user.role,
          expiry: authExpiry.toISOString()
        }));
        
        // Success - call onSuccess with user data
        onSuccess({
          ...user,
          lastLogin: new Date()
        });
      } else {
        // Authentication failed - increment attempts for all users with this role
        for (const roleUser of users) {
          if (roleUser.pinCode) {
            const newAttempts = (roleUser.pinAttempts || 0) + 1;
            const updateData: any = { pinAttempts: newAttempts };
            
            // Lock account after 3 failed attempts
            if (newAttempts >= 3) {
              const lockUntil = new Date();
              lockUntil.setMinutes(lockUntil.getMinutes() + 15); // 15 minute lock
              updateData.pinLockedUntil = lockUntil;
            }
            
            await SupabaseService.updateUser(roleUser.id, updateData);
          }
        }
        
        setAttempts(prev => prev + 1);
        setError('Invalid PIN code. Please try again.');
        setPinCode('');
        
        // Lock after 3 failed attempts
        if (attempts >= 2) {
          setError('Too many failed attempts. Please wait 15 minutes before trying again.');
          setTimeout(() => {
            setAttempts(0);
            setError('');
          }, 15 * 60 * 1000); // 15 minutes
        }
      }
    } catch (error) {
      console.error('Authentication error:', error);
      setError('Authentication failed. Please try again.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handlePinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ''); // Only digits
    if (value.length <= 6) { // Max 6 digits
      setPinCode(value);
      setError('');
    }
  };

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    setError('');
    setPinCode('');
    setAttempts(0);
  };

  const handleBackToRoles = () => {
    setSelectedRole(null);
    setPinCode('');
    setError('');
    setAttempts(0);
  };

  const handleClose = () => {
    setSelectedRole(null);
    setPinCode('');
    setError('');
    setAttempts(0);
    onClose();
  };
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-2xl">
            <span className="text-white font-bold text-2xl">3D</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Sawahil POS</h1>
          <p className="text-gray-600">Secure Access Portal</p>
        </div>

        {!selectedRole ? (
          // Role Selection
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800 text-center mb-4">Select Your Role</h2>
            {roles.map((roleData) => {
              const Icon = roleData.icon;
              return (
                <button
                  key={roleData.role}
                  onClick={() => handleRoleSelect(roleData.role)}
                  className={`w-full group relative bg-gradient-to-r ${roleData.color} ${roleData.hoverColor} text-white p-4 rounded-xl shadow-lg transform transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-300`}
                >
                  <div className="flex items-center">
                    <Icon className="w-8 h-8 mr-4" />
                    <div className="text-left">
                      <h3 className="text-lg font-bold">{roleData.title}</h3>
                      <p className="text-sm text-white/90">{roleData.description}</p>
                    </div>
                  </div>
                </button>
              );
            })}
            
            <button
              onClick={handleClose}
              className="w-full mt-4 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Back to Role Selection
            </button>
          </div>
        ) : (
          // PIN Entry
          <div className="space-y-6">
            <div className="text-center">
              <div className="flex items-center justify-center mb-4">
                {(() => {
                  const roleData = roles.find(r => r.role === selectedRole);
                  const Icon = roleData?.icon || Shield;
                  return <Icon className="w-12 h-12 text-blue-600" />;
                })()}
              </div>
              <h2 className="text-xl font-semibold text-gray-800 mb-2">
                {roles.find(r => r.role === selectedRole)?.title} Access
              </h2>
              <p className="text-gray-600">Enter your PIN to continue</p>
            </div>

            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  PIN Code
                </label>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={pinCode}
                    onChange={handlePinChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-2xl font-mono tracking-widest"
                    placeholder="••••"
                    maxLength={6}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    disabled={isAuthenticating || attempts >= 3}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1 text-center">
                  Enter your 4-6 digit PIN code
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center">
                  <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}

              <div className="space-y-3">
                <button
                  type="submit"
                  disabled={!pinCode.trim() || isAuthenticating || attempts >= 3}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {isAuthenticating ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Authenticating...
                    </>
                  ) : (
                    <>
                      <Lock className="w-5 h-5 mr-2" />
                      Sign In
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleBackToRoles}
                  className="w-full bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Back to Role Selection
                </button>
              </div>
            </form>

            {attempts > 0 && attempts < 3 && (
              <div className="text-center">
                <p className="text-sm text-yellow-600">
                  {3 - attempts} attempt{3 - attempts !== 1 ? 's' : ''} remaining
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-8 text-center">
          <div className="flex items-center justify-center space-x-4 text-sm text-gray-500">
            <div className="flex items-center">
              <Shield className="w-4 h-4 mr-1" />
              <span>Secure</span>
            </div>
            <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
            <span>PIN Protected</span>
            <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
            <span>Cross-Device Sync</span>
          </div>
        </div>
      </div>
    </div>
  );
}