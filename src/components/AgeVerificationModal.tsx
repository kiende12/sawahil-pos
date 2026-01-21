import React, { useState } from 'react';
import { AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

interface AgeVerificationModalProps {
  isOpen: boolean;
  onConfirm: (isVerified: boolean) => void;
  productName: string;
}

export default function AgeVerificationModal({ isOpen, onConfirm, productName }: AgeVerificationModalProps) {
  const [customerAge, setCustomerAge] = useState('');

  if (!isOpen) return null;

  const handleConfirm = (verified: boolean) => {
    onConfirm(verified);
    setCustomerAge('');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
        <div className="flex items-center mb-4">
          <AlertTriangle className="w-8 h-8 text-amber-500 mr-3" />
          <h3 className="text-xl font-bold text-gray-800">Age Verification Required</h3>
        </div>
        
        <p className="text-gray-600 mb-4">
          The customer is purchasing <strong>{productName}</strong>, which is an age-restricted product.
        </p>
        
        <div className="mb-6">
          <label htmlFor="customerAge" className="block text-sm font-medium text-gray-700 mb-2">
            Customer Age (Optional):
          </label>
          <input
            type="number"
            id="customerAge"
            value={customerAge}
            onChange={(e) => setCustomerAge(e.target.value)}
            placeholder="Enter customer's age"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent keyboard-numeric touch-manipulation"
            min="1"
            max="120"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
          />
        </div>
        
        <div className="bg-amber-50 border border-amber-200 rounded-md p-4 mb-6">
          <p className="text-amber-800 text-sm">
            <strong>Verify:</strong> Customer must be 18 years or older and provide valid ID.
          </p>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={() => handleConfirm(true)}
            className="flex-1 bg-emerald-600 text-white py-2 px-4 rounded-md hover:bg-emerald-700 transition-colors flex items-center justify-center"
          >
            <CheckCircle className="w-5 h-5 mr-2" />
            ID Verified
          </button>
          <button
            onClick={() => handleConfirm(false)}
            className="flex-1 bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 transition-colors flex items-center justify-center"
          >
            <XCircle className="w-5 h-5 mr-2" />
            Deny Sale
          </button>
        </div>
      </div>
    </div>
  );
}