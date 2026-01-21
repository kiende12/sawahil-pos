import React, { useState } from 'react';
import { CreditCard, Smartphone, Banknote, X, Plus, Trash2 } from 'lucide-react';
import MpesaPaymentModal from './MpesaPaymentModal';
import { PaymentMethod, PaymentDetails, SplitPayment } from '../types';
import { formatCurrency } from '../utils/calculations';
import { MpesaCallbackResponse } from '../utils/mpesaService';
import { ValidationService } from '../utils/validation';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPayment: (paymentDetails: PaymentDetails) => void;
  total: number;
}

export default function PaymentModal({ isOpen, onClose, onPayment, total }: PaymentModalProps) {
  const [paymentMode, setPaymentMode] = useState<'single' | 'split'>('single');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('cash');
  const [amountReceived, setAmountReceived] = useState('');
  const [mpesaMode, setMpesaMode] = useState<'stk' | 'manual'>('stk');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [cardLastFour, setCardLastFour] = useState('');
  const [cardType, setCardType] = useState('Visa');
  
  // Split payment states
  const [splitPayments, setSplitPayments] = useState<SplitPayment[]>([]);
  const [currentSplitMethod, setCurrentSplitMethod] = useState<PaymentMethod>('cash');
  const [currentSplitAmount, setCurrentSplitAmount] = useState('');
  const [currentPhoneNumber, setCurrentPhoneNumber] = useState('');
  const [currentCardLastFour, setCurrentCardLastFour] = useState('');
  const [currentCardType, setCurrentCardType] = useState('Visa');
  const [showMpesaModal, setShowMpesaModal] = useState(false);

  if (!isOpen) return null;

  const totalPaid = splitPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const remainingAmount = total - totalPaid;

  const handleSinglePayment = () => {
    // Validate payment details
    const paymentDetails: PaymentDetails = { method: selectedMethod };

    if (selectedMethod === 'cash') {
      const received = parseFloat(amountReceived);
      if (received < total) {
        alert('Amount received cannot be less than the total amount due.');
        return;
      }
      paymentDetails.amountReceived = received;
      paymentDetails.change = received - total;
    } else if (selectedMethod === 'card') {
      if (cardLastFour.length !== 4) {
        alert('Please enter the last 4 digits of the card.');
        return;
      }
      paymentDetails.cardDetails = {
        lastFour: cardLastFour,
        type: cardType
      };
    } else if (selectedMethod === 'mpesa') {
      if (mpesaMode === 'stk') {
        // STK Push - validate phone and open modal
        const phoneValidation = ValidationService.validatePhone(phoneNumber);
        if (!phoneValidation.isValid) {
          alert(phoneValidation.errors.join('\n'));
          return;
        }
        setShowMpesaModal(true);
        return;
      } else {
        // Manual M-Pesa entry
        paymentDetails.mpesaDetails = {
          phoneNumber: phoneNumber,
          transactionId: `MP${Date.now().toString().slice(-8)}`
        };
      }
    }

    onPayment(paymentDetails);
    resetForm();
  };

  const handleMpesaSuccess = (transactionDetails: MpesaCallbackResponse) => {
    const paymentDetails: PaymentDetails = {
      method: 'mpesa',
      mpesaDetails: {
        phoneNumber: transactionDetails.phoneNumber || '',
        transactionId: transactionDetails.mpesaReceiptNumber || `MP${Date.now().toString().slice(-8)}`
      }
    };

    setShowMpesaModal(false);
    onPayment(paymentDetails);
    resetForm();
  };

  const addSplitPayment = () => {
    const amount = parseFloat(currentSplitAmount);
    
    if (!amount || amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    if (amount > remainingAmount) {
      alert(`Amount cannot exceed remaining balance of ${formatCurrency(remainingAmount)}`);
      return;
    }

    const splitPayment: SplitPayment = {
      method: currentSplitMethod,
      amount
    };

    if (currentSplitMethod === 'card') {
      if (currentCardLastFour.length !== 4) {
        alert('Please enter the last 4 digits of the card');
        return;
      }
      splitPayment.cardDetails = {
        lastFour: currentCardLastFour,
        type: currentCardType
      };
    } else if (currentSplitMethod === 'mpesa') {
      // For split payments, we'll still use manual entry for now
      // In a full implementation, you might want to handle STK push for each split
      if (currentPhoneNumber.length < 10) {
        alert('Please enter a valid phone number');
        return;
      }
      splitPayment.mpesaDetails = {
        phoneNumber: currentPhoneNumber,
        transactionId: `MP${Date.now().toString().slice(-8)}`
      };
    }

    setSplitPayments([...splitPayments, splitPayment]);
    
    // Reset current split form
    setCurrentSplitAmount('');
    setCurrentPhoneNumber('');
    setCurrentCardLastFour('');
    setCurrentSplitMethod('cash');
  };

  const removeSplitPayment = (index: number) => {
    setSplitPayments(splitPayments.filter((_, i) => i !== index));
  };

  const handleSplitPayment = () => {
    if (splitPayments.length === 0) {
      alert('Please add at least one payment');
      return;
    }

    if (remainingAmount > 0) {
      alert(`Please complete the payment. Remaining amount: ${formatCurrency(remainingAmount)}`);
      return;
    }

    const paymentDetails: PaymentDetails = {
      method: 'cash', // Default, will be overridden by splitPayments
      splitPayments
    };

    onPayment(paymentDetails);
    resetForm();
  };

  const resetForm = () => {
    setAmountReceived('');
    setPhoneNumber('');
    setMpesaMode('stk');
    setCardLastFour('');
    setCardType('Visa');
    setSplitPayments([]);
    setCurrentSplitAmount('');
    setCurrentPhoneNumber('');
    setCurrentCardLastFour('');
    setCurrentCardType('Visa');
    setPaymentMode('single');
    setShowMpesaModal(false);
  };

  const isFormValid = () => {
    if (paymentMode === 'single') {
      if (selectedMethod === 'cash') {
        return amountReceived && parseFloat(amountReceived) >= total;
      } else if (selectedMethod === 'card') {
        return cardLastFour.length === 4;
      } else if (selectedMethod === 'mpesa') {
        return mpesaMode === 'manual' || (mpesaMode === 'stk' && phoneNumber.length >= 10);
      }
    } else {
      return splitPayments.length > 0 && remainingAmount === 0;
    }
    return false;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full mx-4 max-h-screen overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-800">Payment</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="mb-6">
          <p className="text-2xl font-bold text-blue-600 text-center">
            Total: {formatCurrency(total)}
          </p>
        </div>

        {/* Payment Mode Selection */}
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Payment Mode</h4>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setPaymentMode('single')}
              className={`p-3 border rounded-lg text-center ${
                paymentMode === 'single'
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              Single Payment
            </button>
            <button
              onClick={() => setPaymentMode('split')}
              className={`p-3 border rounded-lg text-center ${
                paymentMode === 'split'
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-300 hover:border-gray-400'
              }`}
            >
              Split Payment
            </button>
          </div>
        </div>

        {paymentMode === 'single' ? (
          // Single Payment Mode
          <>
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Payment Method</h4>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => setSelectedMethod('cash')}
                  className={`p-3 border rounded-lg flex flex-col items-center ${
                    selectedMethod === 'cash'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <Banknote className="w-6 h-6 mb-1" />
                  <span className="text-xs">Cash</span>
                </button>
                <button
                  onClick={() => setSelectedMethod('card')}
                  className={`p-3 border rounded-lg flex flex-col items-center ${
                    selectedMethod === 'card'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <CreditCard className="w-6 h-6 mb-1" />
                  <span className="text-xs">Card</span>
                </button>
                <button
                  onClick={() => setSelectedMethod('mpesa')}
                  className={`p-3 border rounded-lg flex flex-col items-center ${
                    selectedMethod === 'mpesa'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <Smartphone className="w-6 h-6 mb-1" />
                  <span className="text-xs">M-Pesa</span>
                </button>
              </div>
            </div>

            {selectedMethod === 'cash' && (
              <div className="mb-6">
                <label htmlFor="amountReceived" className="block text-sm font-medium text-gray-700 mb-2">
                  Amount Received
                </label>
                <input
                  type="number"
                  id="amountReceived"
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(e.target.value)}
                  placeholder="Enter amount received"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent keyboard-tel touch-manipulation"
                  inputMode="tel"
                  autoComplete="tel"
                  step="0.01"
                  min={total}
                />
                {amountReceived && parseFloat(amountReceived) >= total && (
                  <p className="mt-2 text-sm text-emerald-600">
                    Change: {formatCurrency(parseFloat(amountReceived) - total)}
                  </p>
                )}
              </div>
            )}

            {selectedMethod === 'card' && (
              <div className="mb-6 space-y-4">
                <div>
                  <label htmlFor="cardType" className="block text-sm font-medium text-gray-700 mb-2">
                    Card Type
                  </label>
                  <select
                    id="cardType"
                    value={cardType}
                    onChange={(e) => setCardType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="Visa">Visa</option>
                    <option value="Mastercard">Mastercard</option>
                    <option value="American Express">American Express</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cardLastFour" className="block text-sm font-medium text-gray-700 mb-2">
                    Last 4 Digits
                  </label>
                  <input
                    type="text"
                    id="cardLastFour"
                    value={cardLastFour}
                    onChange={(e) => setCardLastFour(e.target.value.slice(0, 4))}
                    placeholder="1234"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent keyboard-numeric touch-manipulation"
                    maxLength={4}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                  />
                </div>
              </div>
            )}

            {selectedMethod === 'mpesa' && (
              <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center mb-2">
                  <Smartphone className="w-5 h-5 text-green-600 mr-2" />
                  <h4 className="font-medium text-green-800">M-Pesa Payment Options</h4>
                </div>
                
                {/* M-Pesa Mode Selection */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-3">Choose Payment Method</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setMpesaMode('stk')}
                      className={`p-3 border rounded-lg text-center text-sm ${
                        mpesaMode === 'stk'
                          ? 'border-green-500 bg-green-100 text-green-700'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <div className="font-medium">STK Push</div>
                      <div className="text-xs text-gray-600">Send payment request</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMpesaMode('manual')}
                      className={`p-3 border rounded-lg text-center text-sm ${
                        mpesaMode === 'manual'
                          ? 'border-green-500 bg-green-100 text-green-700'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <div className="font-medium">Direct Payment</div>
                      <div className="text-xs text-gray-600">Customer pays manually</div>
                    </button>
                  </div>
                </div>

                {mpesaMode === 'stk' ? (
                  <div>
                    <p className="text-green-700 text-sm mb-3">
                      We'll send a payment request directly to the customer's phone. They'll receive a prompt to enter their M-Pesa PIN.
                    </p>
                    <div className="mb-4">
                      <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-2">
                        Customer Phone Number *
                      </label>
                      <input
                        type="tel"
                        id="phoneNumber"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="0712345678 or 254712345678"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-transparent keyboard-tel touch-manipulation"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Enter the customer's M-Pesa registered phone number
                      </p>
                    </div>
                    <div className="bg-white border border-green-200 rounded p-3">
                      <p className="text-sm text-gray-700">
                        <strong>STK Push Process:</strong>
                        <br />1. Customer provides their M-Pesa phone number
                        <br />2. Payment request sent to their phone automatically
                        <br />3. Customer enters M-Pesa PIN on their phone
                        <br />4. Payment confirmed instantly
                      </p>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-green-700 text-sm mb-3">
                      Customer will pay directly using their M-Pesa app or by dialing *334#. Perfect for customers who prefer to initiate the payment themselves.
                    </p>
                    <div className="mb-4">
                      <label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700 mb-2">
                        Customer Phone Number (Optional)
                      </label>
                      <input
                        type="tel"
                        id="phoneNumber"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="0712345678 (for records)"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-green-500 focus:border-transparent keyboard-tel touch-manipulation"
                        inputMode="tel"
                        autoComplete="tel"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Optional: For record keeping and customer service
                      </p>
                    </div>
                    <div className="bg-white border border-green-200 rounded p-3">
                      <p className="text-sm text-gray-700">
                        <strong>Direct Payment Process:</strong>
                        <br />1. Tell customer the amount: <strong>KSh {total.toLocaleString()}</strong>
                        <br />2. Customer opens M-Pesa app or dials *334#
                        <br />3. Customer sends money to your business number
                        <br />4. Confirm payment received before completing sale
                      </p>
                      <div className="mt-2 p-2 bg-green-100 rounded text-xs">
                        <strong>Tip:</strong> Ask customer to show you the M-Pesa confirmation message before completing the transaction.
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={handleSinglePayment}
              disabled={!isFormValid()}
              className="w-full bg-emerald-600 text-white py-4 px-4 rounded-lg hover:bg-emerald-700 transition-colors font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed text-lg touch-manipulation"
            >
              Complete Payment
            </button>
          </>
        ) : (
          // Split Payment Mode
          <>
            {/* Payment Summary */}
            <div className="mb-6 bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-sm text-gray-600">Total Amount</p>
                  <p className="text-lg font-bold text-gray-800">{formatCurrency(total)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Amount Paid</p>
                  <p className="text-lg font-bold text-emerald-600">{formatCurrency(totalPaid)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Remaining</p>
                  <p className="text-lg font-bold text-red-600">{formatCurrency(remainingAmount)}</p>
                </div>
              </div>
            </div>

            {/* Existing Split Payments */}
            {splitPayments.length > 0 && (
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Payment Breakdown</h4>
                <div className="space-y-2">
                  {splitPayments.map((payment, index) => (
                    <div key={index} className="flex items-center justify-between bg-white border border-gray-200 rounded-lg p-3">
                      <div className="flex items-center">
                        {payment.method === 'cash' && <Banknote className="w-4 h-4 mr-2 text-green-600" />}
                        {payment.method === 'card' && <CreditCard className="w-4 h-4 mr-2 text-blue-600" />}
                        {payment.method === 'mpesa' && <Smartphone className="w-4 h-4 mr-2 text-purple-600" />}
                        <div>
                          <p className="font-medium capitalize">{payment.method}</p>
                          {payment.cardDetails && (
                            <p className="text-xs text-gray-500">{payment.cardDetails.type} ****{payment.cardDetails.lastFour}</p>
                          )}
                          {payment.mpesaDetails && (
                            <p className="text-xs text-gray-500">{payment.mpesaDetails.phoneNumber}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center">
                        <span className="font-bold text-gray-800 mr-3">{formatCurrency(payment.amount)}</span>
                        <button
                          onClick={() => removeSplitPayment(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Add New Split Payment */}
            {remainingAmount > 0 && (
              <div className="mb-6 border border-gray-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Add Payment</h4>
                
                {/* Payment Method Selection */}
                <div className="grid grid-cols-3 gap-2 mb-4">
                  <button
                    onClick={() => setCurrentSplitMethod('cash')}
                    className={`p-2 border rounded-lg flex flex-col items-center ${
                      currentSplitMethod === 'cash'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <Banknote className="w-5 h-5 mb-1" />
                    <span className="text-xs">Cash</span>
                  </button>
                  <button
                    onClick={() => setCurrentSplitMethod('card')}
                    className={`p-2 border rounded-lg flex flex-col items-center ${
                      currentSplitMethod === 'card'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <CreditCard className="w-5 h-5 mb-1" />
                    <span className="text-xs">Card</span>
                  </button>
                  <button
                    onClick={() => setCurrentSplitMethod('mpesa')}
                    className={`p-2 border rounded-lg flex flex-col items-center ${
                      currentSplitMethod === 'mpesa'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <Smartphone className="w-5 h-5 mb-1" />
                    <span className="text-xs">M-Pesa</span>
                  </button>
                </div>

                {/* Amount Input */}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount (Max: {formatCurrency(remainingAmount)})
                  </label>
                  <input
                    type="number"
                    value={currentSplitAmount}
                    onChange={(e) => setCurrentSplitAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent keyboard-decimal touch-manipulation"
                    max={remainingAmount}
                    inputMode="decimal"
                    autoComplete="off"
                  />
                </div>

                {/* Method-specific fields */}
                {currentSplitMethod === 'card' && (
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Card Type</label>
                      <select
                        value={currentCardType}
                        onChange={(e) => setCurrentCardType(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="Visa">Visa</option>
                        <option value="Mastercard">Mastercard</option>
                        <option value="American Express">American Express</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Last 4 Digits</label>
                      <input
                        type="text"
                        value={currentCardLastFour}
                        onChange={(e) => setCurrentCardLastFour(e.target.value.slice(0, 4))}
                        placeholder="1234"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        maxLength={4}
                      />
                    </div>
                  </div>
                )}

                {currentSplitMethod === 'mpesa' && (
                  <div className="mb-4">
                    <div className="mb-3">
                      <label className="block text-sm font-medium text-gray-700 mb-2">M-Pesa Payment Type</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setMpesaMode('stk')}
                          className={`p-2 border rounded text-xs text-center ${
                            mpesaMode === 'stk'
                              ? 'border-green-500 bg-green-100 text-green-700'
                              : 'border-gray-300 hover:border-gray-400'
                          }`}
                        >
                          <div className="font-medium">STK Push</div>
                          <div className="text-xs text-gray-500">Auto prompt</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMpesaMode('manual')}
                          className={`p-2 border rounded text-xs text-center ${
                            mpesaMode === 'manual'
                              ? 'border-green-500 bg-green-100 text-green-700'
                              : 'border-gray-300 hover:border-gray-400'
                          }`}
                        >
                          <div className="font-medium">Direct</div>
                          <div className="text-xs text-gray-500">Manual pay</div>
                        </button>
                      </div>
                    </div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number {mpesaMode === 'stk' ? '*' : '(Optional)'}
                    </label>
                    <input
                      type="tel"
                      value={currentPhoneNumber}
                      onChange={(e) => setCurrentPhoneNumber(e.target.value)}
                      placeholder="0712345678"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent keyboard-numeric touch-manipulation"
                      required={mpesaMode === 'stk'}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      {mpesaMode === 'stk' 
                        ? 'Required for STK Push payment'
                        : 'Optional - for record keeping'
                      }
                    </p>
                  </div>
                )}

                <button
                  onClick={addSplitPayment}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Payment
                </button>
              </div>
            )}

            <button
              onClick={handleSplitPayment}
              disabled={!isFormValid()}
              className="w-full bg-emerald-600 text-white py-3 px-4 rounded-lg hover:bg-emerald-700 transition-colors font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed"
            >
              Complete Split Payment
            </button>
          </>
        )}
      </div>

      {/* M-Pesa STK Push Modal */}
      <MpesaPaymentModal
        isOpen={showMpesaModal}
        onClose={() => setShowMpesaModal(false)}
        onSuccess={handleMpesaSuccess}
        amount={total}
        transactionRef={`TXN${Date.now().toString().slice(-6)}`}
        customerPhone={phoneNumber}
      />
    </div>
  );
}