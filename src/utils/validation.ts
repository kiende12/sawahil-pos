export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export class ValidationService {
  static validateEmail(email: string): ValidationResult {
    const errors: string[] = [];
    
    if (!email) {
      errors.push('Email is required');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push('Please enter a valid email address');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validatePhone(phone: string): ValidationResult {
    const errors: string[] = [];
    const cleanPhone = phone.replace(/\D/g, '');
    
    if (!phone) {
      errors.push('Phone number is required');
    } else if (cleanPhone.length < 10) {
      errors.push('Phone number must be at least 10 digits');
    } else if (!/^(\+254|254|0)?[17]\d{8}$/.test(cleanPhone)) {
      errors.push('Please enter a valid Kenyan phone number');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validatePrice(price: number): ValidationResult {
    const errors: string[] = [];
    
    if (price < 0) {
      errors.push('Price cannot be negative');
    } else if (price === 0) {
      errors.push('Price must be greater than zero');
    } else if (price > 1000000) {
      errors.push('Price seems unusually high');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateStock(stock: number): ValidationResult {
    const errors: string[] = [];
    
    if (stock < 0) {
      errors.push('Stock cannot be negative');
    } else if (!Number.isInteger(stock)) {
      errors.push('Stock must be a whole number');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateSKU(sku: string, existingSKUs: string[] = []): ValidationResult {
    const errors: string[] = [];
    
    if (!sku) {
      errors.push('SKU is required');
    } else if (sku.length < 3) {
      errors.push('SKU must be at least 3 characters');
    } else if (!/^[A-Z0-9]+$/.test(sku)) {
      errors.push('SKU must contain only uppercase letters and numbers');
    } else if (existingSKUs.includes(sku)) {
      errors.push('SKU already exists');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateBarcode(barcode: string, existingBarcodes: string[] = []): ValidationResult {
    const errors: string[] = [];
    
    if (!barcode) {
      errors.push('Barcode is required');
    } else if (!/^\d{8,14}$/.test(barcode)) {
      errors.push('Barcode must be 8-14 digits');
    } else if (existingBarcodes.includes(barcode)) {
      errors.push('Barcode already exists');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateRequired(value: string, fieldName: string): ValidationResult {
    const errors: string[] = [];
    
    if (!value || value.trim().length === 0) {
      errors.push(`${fieldName} is required`);
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  static validateAge(age: number): ValidationResult {
    const errors: string[] = [];
    
    if (age < 18) {
      errors.push('Customer must be at least 18 years old');
    } else if (age > 120) {
      errors.push('Please enter a valid age');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }
}