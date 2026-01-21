import React, { useState, useEffect } from 'react';
import { X, Smartphone, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import { MpesaService, MpesaCallbackResponse } from '../utils/mpesaService';

interface MpesaPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (transactionDetails: MpesaCallbackResponse) => void;
  amount: number;
  transactionRef: string;
  customerPhone: string;
}

type PaymentStatus = 'idle' | 'initiating' | 'waiting' | 'success' | 'failed';

export default function MpesaPaymentModal({
  isOpen,
  onClose,
  onSuccess,
  amount,
  transactionRef,
  customerPhone,
}: MpesaPaymentModalProps) {
  const [status, setStatus] = useState<PaymentStatus>('idle');
  const [error, setError] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState(customerPhone);

  useEffect(() => {
    if (isOpen) {
      setStatus('idle');
      setError('');
      setPhoneNumber(customerPhone);
    }
  }, [isOpen, customerPhone]);

  const initiatePayment = async () => {
    if (!phoneNumber.trim()) {
      setError('Please enter a valid phone number');
      return;
    }

    setStatus('initiating');
    setError('');

    try {
      const mpesaService = new MpesaService();
      const response = await mpesaService.initiateSTKPush({
        phoneNumber: phoneNumber,
        amount: amount,
        transactionRef: transactionRef,
        description: `Payment for transaction ${transactionRef}`
      });

      if (response.success) {
        setStatus('waiting');
        // Poll for payment status
        pollPaymentStatus(response.checkoutRequestId);
      } else {
        setStatus('failed');
        setError(response.message || 'Failed to initiate payment');
      }
    } catch (err) {
      setStatus('failed');
      setError('Network error. Please try again.');
    }
  };

  const pollPaymentStatus = async (checkoutRequestId: string) => {
    const maxAttempts = 30; // 30 seconds
    let attempts = 0;

    const poll = async () => {
      try {
        const mpesaService = new MpesaService();
        const statusResponse = await mpesaService.checkPaymentStatus(checkoutRequestId);

        if (statusResponse.success && statusResponse.data) {
          setStatus('success');
          onSuccess(statusResponse.data);
          return;
        }

        if (statusResponse.failed) {
          setStatus('failed');
          setError(statusResponse.message || 'Payment failed');
          return;
        }

        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 1000); // Poll every second
        } else {
          setStatus('failed');
          setError('Payment timeout. Please try again.');
        }
      } catch (err) {
        setStatus('failed');
        setError('Error checking payment status');
      }
    };

    poll();
  };

  const handleClose = () => {
    if (status !== 'waiting' && status !== 'initiating') {
      onClose();
    }
  };

  const formatPhoneNumber = (phone: string) => {
    // Remove any non-digit characters
    const cleaned = phone.replace(/\D/g, '');
    
    // Format as Kenyan number
    if (cleaned.startsWith('254')) {
      return cleaned;
    } else if (cleaned.startsWith('0')) {
      return '254' + cleaned.substring(1);
    } else if (cleaned.length === 9) {
      return '254' + cleaned;
    }
    return cleaned;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    setPhoneNumber(formatted);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2">
            <Smartphone className="w-6 h-6 text-green-600" />
            <h3 className="text-xl font-bold text-gray-800">M-Pesa Payment</h3>
          </div>
          <button 
            onClick={handleClose} 
            className="text-gray-400 hover:text-gray-600 disabled:opacity-50"
            disabled={status === 'waiting' || status === 'initiating'}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Amount:</span>
              <span className="text-xl font-bold text-green-600">KSh {amount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center mt-2">
              <span className="text-gray-600">Reference:</span>
              <span className="text-sm font-mono text-gray-800">{transactionRef}</span>
            </div>
          </div>

          {status === 'idle' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={handlePhoneChange}
                  placeholder="254712345678"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent keyboard-tel touch-manipulation"
                  inputMode="tel"
                  autoComplete="tel"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter phone number in format: 254XXXXXXXXX
                </p>
              </div>

              <button
                onClick={initiatePayment}
                className="w-full bg-green-600 text-white py-3 px-4 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 font-medium"
              >
                Pay with M-Pesa
              </button>
            </>
          )}

          {status === 'initiating' && (
            <div className="text-center py-8">
              <Loader className="w-8 h-8 animate-spin text-green-600 mx-auto mb-4" />
              <p className="text-gray-600">Initiating payment...</p>
            </div>
          )}

          {status === 'waiting' && (
            <div className="text-center py-8">
              <Smartphone className="w-12 h-12 text-green-600 mx-auto mb-4 animate-pulse" />
              <h4 className="text-lg font-semibold text-gray-800 mb-2">Check Your Phone</h4>
              <p className="text-gray-600 mb-4">
                A payment request has been sent to your phone. Please enter your M-Pesa PIN to complete the transaction.
              </p>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="text-sm text-yellow-800">
                  Waiting for payment confirmation...
                </p>
              </div>
            </div>
          )}

          {status === 'success' && (
            <div className="text-center py-8">
              <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
              <h4 className="text-lg font-semibold text-green-800 mb-2">Payment Successful!</h4>
              <p className="text-gray-600">
                Your M-Pesa payment has been processed successfully.
              </p>
            </div>
          )}

          {status === 'failed' && (
            <div className="text-center py-8">
              <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
              <h4 className="text-lg font-semibold text-red-800 mb-2">Payment Failed</h4>
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={() => setStatus('idle')}
                className="bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              >
                Try Again
              </button>
            </div>
          )}

          {error && status === 'idle' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-500 text-center">
            Powered by M-Pesa • Secure payments
          </p>
        </div>
      </div>
    </div>
  );
}