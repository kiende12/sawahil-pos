import React, { useState } from 'react';
import { User2, Save, X, Lock } from 'lucide-react';
import { User } from '../types';
import { SupabaseService } from '../services/supabaseService';

interface UserProfileProps {
  user: User;
  onUpdateUser: (updatedUser: User) => void;
}

interface ProfileForm {
  firstName: string;
  lastName: string;
  email: string;
}

export default function UserProfile({ user, onUpdateUser }: UserProfileProps) {
  const [isEditing, setIsEditing] = useState(false);
  
  const [profileForm, setProfileForm] = useState<ProfileForm>({
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email
  });

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const updatedUser: User = {
      ...user,
      firstName: profileForm.firstName,
      lastName: profileForm.lastName,
      email: profileForm.email
    };

    // Update user in Supabase
    const updateUserInSupabase = async () => {
      try {
        await SupabaseService.updateUser(user.id, updatedUser);
        console.log('User updated in Supabase successfully');
      } catch (error) {
        console.error('Failed to update user in Supabase:', error);
      }
    };
    
    updateUserInSupabase();
    onUpdateUser(updatedUser);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setProfileForm({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email
    });
    setIsEditing(false);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <User2 className="w-6 h-6 text-blue-600 mr-2" />
          <h2 className="text-2xl font-bold text-gray-800">My Profile</h2>
        </div>
        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <User2 className="w-4 h-4 mr-2" />
            Edit Profile
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Profile Information */}
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Profile Information</h3>
          
          {isEditing ? (
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  First Name *
                </label>
                <input
                  type="text"
                  value={profileForm.firstName}
                  onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
                  autoComplete="given-name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Last Name *
                </label>
                <input
                  type="text"
                  value={profileForm.lastName}
                  onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
                  autoComplete="family-name"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent touch-manipulation"
                  inputMode="email"
                  autoComplete="email"
                  required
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
              <div className="flex items-center justify-center mb-6">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-2xl font-bold text-blue-600">
                    {user.firstName[0]}{user.lastName[0]}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Full Name</label>
                <p className="text-gray-900 text-lg">{user.firstName} {user.lastName}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <p className="text-gray-900">{user.email}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Username</label>
                <p className="text-gray-900">@{user.username}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Role</label>
                <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 capitalize">
                  {user.role}
                </span>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Member Since</label>
                <p className="text-gray-900">{user.createdAt.toLocaleDateString()}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Last Login</label>
                <p className="text-gray-900">
                  {user.lastLogin ? user.lastLogin.toLocaleDateString() + ' ' + user.lastLogin.toLocaleTimeString() : 'Never'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Security Settings */}
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Security Settings</h3>
          
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-800 mb-2">Account Status</h4>
              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {user.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-medium text-blue-800 mb-2">Role Information</h4>
              <p className="text-blue-700 text-sm">
                You are currently logged in as a <strong className="capitalize">{user.role}</strong>.
                {user.role === 'admin' && ' You have full access to all system features.'}
                {user.role === 'manager' && ' You can manage inventory, reports, and staff operations.'}
                {user.role === 'cashier' && ' You can process sales and manage the cash drawer.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}