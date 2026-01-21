import React, { useState } from 'react';
import { Store, Save, X, Upload, Image } from 'lucide-react';
import { SupabaseService } from '../services/supabaseService';
import { AuditLogger } from '../utils/auditLogger';

interface ShopSettingsProps {
  settings: any;
  onUpdateSettings: (settings: any) => void;
  currentUser?: any;
}

export default function ShopSettings({ settings, onUpdateSettings, currentUser }: ShopSettingsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [auditLogger] = useState(() => AuditLogger.getInstance());
  
  const [settingsForm, setSettingsForm] = useState({
    shopName: settings.shopName || 'Sawahil POS',
    shopDescription: settings.shopDescription || 'Professional Point of Sale System',
    address: settings.address || '',
    phone: settings.phone || '',
    email: settings.email || '',
    logo: settings.logo || ''
  });

  const handleLogoUpload = async (file: File) => {
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      alert('Please upload a valid image file (JPEG, PNG, or WebP)');
      return;
    }

    // Validate file size (2MB max for logo)
    if (file.size > 2 * 1024 * 1024) {
      alert('Logo file size must be less than 2MB');
      return;
    }

    setIsUploading(true);
    try {
      // Upload to Supabase Storage
      const logoUrl = await SupabaseService.uploadProductImage(file, 'shop_logo');
      setSettingsForm(prev => ({ ...prev, logo: logoUrl }));
      console.log('Logo uploaded successfully:', logoUrl);
    } catch (error) {
      console.error('Logo upload failed:', error);
      alert(`Logo upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleLogoUpload(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // Create updated settings object with proper structure
      const updatedSettings = {
        id: settings.id || crypto.randomUUID(),
        shopName: settingsForm.shopName,
        shopDescription: settingsForm.shopDescription,
        address: settingsForm.address,
        phone: settingsForm.phone,
        email: settingsForm.email,
        logo: settingsForm.logo,
        createdAt: settings.createdAt || new Date(),
        updatedAt: new Date()
      };

      // Save to Supabase
      await SupabaseService.saveShopSettings(updatedSettings);
      
      // Update local state immediately
      onUpdateSettings(updatedSettings);
      
      // Log the audit trail
      if (currentUser) {
        const changes = AuditLogger.compareObjects(settings, updatedSettings, {
          shopName: 'Shop Name',
          shopDescription: 'Shop Description',
          address: 'Address',
          phone: 'Phone',
          email: 'Email',
          logo: 'Logo'
        });
        
        auditLogger.logAction(
          currentUser,
          'update',
          'settings',
          'shop_settings',
          'Shop Settings',
          changes
        );
      }
      
      setIsEditing(false);
      
      // Force update across all components
      window.dispatchEvent(new Event('shopSettingsUpdated'));
      
      alert('Shop settings updated successfully!');
    } catch (error) {
      console.error('Error saving shop settings:', error);
      alert('Failed to save shop settings. Please try again.');
    }
  };

  const handleCancel = () => {
    setSettingsForm({
      shopName: settings.shopName || 'Sawahil POS',
      shopDescription: settings.shopDescription || 'Professional Point of Sale System',
      address: settings.address || '',
      phone: settings.phone || '',
      email: settings.email || '',
      logo: settings.logo || ''
    });
    setIsEditing(false);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Store className="w-6 h-6 text-blue-600 mr-2" />
          <h2 className="text-2xl font-bold text-gray-800">Shop Settings</h2>
        </div>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <Store className="w-4 h-4 mr-2" />
            Edit Settings
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Shop Information */}
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Shop Information</h3>
          
          {isEditing ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Shop Name *
                </label>
                <input
                  type="text"
                  value={settingsForm.shopName}
                  onChange={(e) => setSettingsForm({ ...settingsForm, shopName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                  placeholder="Enter your shop name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Shop Description
                </label>
                <input
                  type="text"
                  value={settingsForm.shopDescription}
                  onChange={(e) => setSettingsForm({ ...settingsForm, shopDescription: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Brief description of your business"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Address
                </label>
                <textarea
                  value={settingsForm.address}
                  onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Shop address"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={settingsForm.phone}
                  onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Shop phone number"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={settingsForm.email}
                  onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Shop email address"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  className="bg-emerald-600 text-white px-4 py-2 rounded-md hover:bg-emerald-700 transition-colors flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors flex items-center"
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Shop Name</label>
                <p className="text-gray-900 text-lg font-semibold">{settings.shopName}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <p className="text-gray-900">{settings.shopDescription}</p>
              </div>

              {settings.address && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Address</label>
                  <p className="text-gray-900">{settings.address}</p>
                </div>
              )}

              {settings.phone && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Phone</label>
                  <p className="text-gray-900">{settings.phone}</p>
                </div>
              )}

              {settings.email && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Email</label>
                  <p className="text-gray-900">{settings.email}</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700">Last Updated</label>
                <p className="text-gray-900">
                  {settings.updatedAt ? new Date(settings.updatedAt).toLocaleDateString() : 'Never'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Logo Management */}
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Shop Logo</h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-center mb-6">
              {settingsForm.logo ? (
                <div className="relative">
                  <img
                    src={settingsForm.logo}
                    alt="Shop Logo"
                    className="w-32 h-32 object-contain rounded-lg border border-gray-300"
                    onError={(e) => {
                      console.error('Logo failed to load:', settingsForm.logo);
                      setSettingsForm(prev => ({ ...prev, logo: '' }));
                    }}
                  />
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => setSettingsForm(prev => ({ ...prev, logo: '' }))}
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                    >
                      ×
                    </button>
                  )}
                </div>
              ) : (
                <div className="w-32 h-32 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-4xl">
                    {settingsForm.shopName ? settingsForm.shopName.substring(0, 2).toUpperCase() : '3D'}
                  </span>
                </div>
              )}
            </div>

            {isEditing && (
              <div>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="logo-upload"
                />
                
                <button
                  type="button"
                  onClick={() => document.getElementById('logo-upload')?.click()}
                  disabled={isUploading}
                  className="w-full bg-gray-100 text-gray-700 py-2 px-3 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center disabled:opacity-50"
                >
                  {isUploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload Logo
                    </>
                  )}
                </button>
                
                <p className="text-xs text-gray-500 mt-2 text-center">
                  JPEG, PNG, WebP • Max 2MB • Recommended: Square format
                </p>
              </div>
            )}

            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-medium text-blue-800 mb-2">Logo Usage</h4>
              <p className="text-blue-700 text-sm">
                Your logo will appear on:
              </p>
              <ul className="text-blue-700 text-sm mt-2 space-y-1">
                <li>• Login screen</li>
                <li>• App header</li>
                <li>• Receipts and reports</li>
                <li>• All printed materials</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Section */}
      <div className="mt-8 pt-6 border-t border-gray-200">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Preview</h3>
        <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg p-6">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              {settingsForm.logo ? (
                <img
                  src={settingsForm.logo}
                  alt="Logo Preview"
                  className="w-full h-full object-contain rounded-xl"
                  onError={(e) => {
                    console.error('Preview logo failed to load:', settingsForm.logo);
                  }}
                />
              ) : (
                <span className="text-white font-bold text-xl">
                  {settingsForm.shopName ? settingsForm.shopName.substring(0, 2).toUpperCase() : 'KH'}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-1">{settingsForm.shopName}</h2>
            <p className="text-gray-600">{settingsForm.shopDescription}</p>
            {settingsForm.address && (
              <p className="text-sm text-gray-500 mt-2">{settingsForm.address}</p>
            )}
            <div className="flex items-center justify-center space-x-4 text-sm text-gray-500 mt-2">
              {settingsForm.phone && <span>{settingsForm.phone}</span>}
              {settingsForm.email && <span>{settingsForm.email}</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}