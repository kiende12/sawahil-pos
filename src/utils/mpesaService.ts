export interface MpesaSTKPushRequest {
  phoneNumber: string;
  amount: number;
  accountReference: string;
  transactionDesc: string;
}

export interface MpesaSTKPushResponse {
  merchantRequestID: string;
  checkoutRequestID: string;
  responseCode: string;
  responseDescription: string;
  customerMessage: string;
}

export interface MpesaCallbackResponse {
  merchantRequestID: string;
  checkoutRequestID: string;
  resultCode: number;
  resultDesc: string;
  amount?: number;
  mpesaReceiptNumber?: string;
  transactionDate?: string;
  phoneNumber?: string;
}

export class MpesaService {
  private static instance: MpesaService;
  private baseUrl = 'https://sandbox.safaricom.co.ke'; // Use production URL in live environment
  private consumerKey = import.meta.env.VITE_MPESA_CONSUMER_KEY || 'demo_key';
  private consumerSecret = import.meta.env.VITE_MPESA_CONSUMER_SECRET || 'demo_secret';
  private businessShortCode = import.meta.env.VITE_MPESA_SHORTCODE || '174379';
  private passkey = import.meta.env.VITE_MPESA_PASSKEY || 'demo_passkey';
  private callbackUrl = import.meta.env.VITE_MPESA_CALLBACK_URL || 'https://your-domain.com/mpesa/callback';

  static getInstance(): MpesaService {
    if (!MpesaService.instance) {
      MpesaService.instance = new MpesaService();
    }
    return MpesaService.instance;
  }

  private async getAccessToken(): Promise<string> {
    try {
      // In a real implementation, this would make an actual API call
      // For demo purposes, we'll simulate the token generation
      const credentials = btoa(`${this.consumerKey}:${this.consumerSecret}`);
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Return a mock token for demo
      return 'mock_access_token_' + Date.now();
    } catch (error) {
      console.error('Failed to get M-Pesa access token:', error);
      throw new Error('Failed to authenticate with M-Pesa');
    }
  }

  private generatePassword(): string {
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
    const password = btoa(`${this.businessShortCode}${this.passkey}${timestamp}`);
    return password;
  }

  private generateTimestamp(): string {
    return new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
  }

  private formatPhoneNumber(phoneNumber: string): string {
    // Remove any non-digit characters
    let cleaned = phoneNumber.replace(/\D/g, '');
    
    // Handle different formats
    if (cleaned.startsWith('0')) {
      cleaned = '254' + cleaned.slice(1);
    } else if (cleaned.startsWith('+254')) {
      cleaned = cleaned.slice(1);
    } else if (cleaned.startsWith('254')) {
      // Already in correct format
    } else if (cleaned.length === 9) {
      cleaned = '254' + cleaned;
    }
    
    return cleaned;
  }

  async initiateSTKPush(request: MpesaSTKPushRequest): Promise<MpesaSTKPushResponse> {
    try {
      const accessToken = await this.getAccessToken();
      const formattedPhone = this.formatPhoneNumber(request.phoneNumber);
      const timestamp = this.generateTimestamp();
      const password = this.generatePassword();

      const payload = {
        BusinessShortCode: this.businessShortCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.round(request.amount), // M-Pesa requires whole numbers
        PartyA: formattedPhone,
        PartyB: this.businessShortCode,
        PhoneNumber: formattedPhone,
        CallBackURL: this.callbackUrl,
        AccountReference: request.accountReference,
        TransactionDesc: request.transactionDesc
      };

      console.log('Initiating M-Pesa STK Push:', payload);

      // Simulate API call for demo purposes
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Mock successful response
      const mockResponse: MpesaSTKPushResponse = {
        merchantRequestID: `MOCK_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        checkoutRequestID: `ws_CO_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        responseCode: '0',
        responseDescription: 'Success. Request accepted for processing',
        customerMessage: `A payment request has been sent to ${formattedPhone}. Please enter your M-Pesa PIN to complete the transaction.`
      };

      return mockResponse;

      // Real implementation would look like this:
      /*
      const response = await fetch(`${this.baseUrl}/mpesa/stkpush/v1/processrequest`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`M-Pesa API error: ${response.status}`);
      }

      return await response.json();
      */
    } catch (error) {
      console.error('M-Pesa STK Push failed:', error);
      throw new Error('Failed to initiate M-Pesa payment. Please try again.');
    }
  }

  async querySTKPushStatus(checkoutRequestID: string): Promise<MpesaCallbackResponse> {
    try {
      const accessToken = await this.getAccessToken();
      const timestamp = this.generateTimestamp();
      const password = this.generatePassword();

      const payload = {
        BusinessShortCode: this.businessShortCode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestID
      };

      console.log('Querying M-Pesa transaction status:', payload);

      // Simulate API call and random success/failure for demo
      await new Promise(resolve => setTimeout(resolve, 1500));

      const isSuccess = Math.random() > 0.3; // 70% success rate for demo

      if (isSuccess) {
        return {
          merchantRequestID: `MOCK_${Date.now()}`,
          checkoutRequestID,
          resultCode: 0,
          resultDesc: 'The service request is processed successfully.',
          amount: 100, // This would come from the actual transaction
          mpesaReceiptNumber: `MP${Date.now().toString().slice(-8)}`,
          transactionDate: new Date().toISOString(),
          phoneNumber: '254712345678'
        };
      } else {
        return {
          merchantRequestID: `MOCK_${Date.now()}`,
          checkoutRequestID,
          resultCode: 1032,
          resultDesc: 'Request cancelled by user'
        };
      }

      // Real implementation:
      /*
      const response = await fetch(`${this.baseUrl}/mpesa/stkpushquery/v1/query`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`M-Pesa Query API error: ${response.status}`);
      }

      return await response.json();
      */
    } catch (error) {
      console.error('M-Pesa status query failed:', error);
      throw new Error('Failed to check payment status');
    }
  }

  // Utility method to start polling for payment status
  async pollPaymentStatus(
    checkoutRequestID: string, 
    onStatusUpdate: (status: MpesaCallbackResponse) => void,
    maxAttempts: number = 30,
    intervalMs: number = 2000
  ): Promise<MpesaCallbackResponse> {
    let attempts = 0;

    return new Promise((resolve, reject) => {
      const poll = async () => {
        try {
          attempts++;
          const status = await this.querySTKPushStatus(checkoutRequestID);
          
          onStatusUpdate(status);

          // Check if transaction is complete (success or failure)
          if (status.resultCode === 0) {
            resolve(status);
            return;
          } else if (status.resultCode !== undefined && status.resultCode !== 1037) {
            // 1037 is "DS timeout" - still processing
            // Any other non-zero code means failure
            resolve(status);
            return;
          }

          // Continue polling if still processing and haven't exceeded max attempts
          if (attempts < maxAttempts) {
            setTimeout(poll, intervalMs);
          } else {
            reject(new Error('Payment status check timed out'));
          }
        } catch (error) {
          if (attempts < maxAttempts) {
            setTimeout(poll, intervalMs);
          } else {
            reject(error);
          }
        }
      };

      poll();
    });
  }
}