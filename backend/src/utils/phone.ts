import { parsePhoneNumberWithError, PhoneNumber } from 'libphonenumber-js';

export interface PhoneValidationResult {
  phone: string;
  normalizedPhone?: string;
  valid: boolean;
  error?: string;
  countryCode?: string;
}

/**
 * Validates and normalizes phone numbers.
 * Auto-prefixes leading + and country code (defaults to IN/+91) for user convenience unless requirePlusPrefix is set.
 */
export function validateAndNormalizePhone(
  rawPhone: string,
  defaultCountry = 'IN',
  requirePlusPrefix = false
): PhoneValidationResult {
  let trimmed = rawPhone ? rawPhone.trim().replace(/[\s\-\(\)]/g, '') : '';

  if (!trimmed) {
    return {
      phone: rawPhone,
      valid: false,
      error: 'Phone number is required',
    };
  }

  if (requirePlusPrefix && !trimmed.startsWith('+')) {
    return {
      phone: rawPhone,
      valid: false,
      error: 'Phone number must include international country code prefix starting with + (e.g. +919876543210)',
    };
  }

  // Strip leading zeros if number does not start with +
  if (!trimmed.startsWith('+')) {
    trimmed = trimmed.replace(/^0+/, '');
  }

  let targetPhone = trimmed;
  if (!targetPhone.startsWith('+')) {
    if (targetPhone.length === 10) {
      targetPhone = `+91${targetPhone}`;
    } else {
      targetPhone = `+${targetPhone}`;
    }
  }

  try {
    const phoneNumber: PhoneNumber | undefined = parsePhoneNumberWithError(targetPhone, defaultCountry as any);

    if (phoneNumber && phoneNumber.isValid()) {
      const normalized = phoneNumber.format('E.164');
      return {
        phone: rawPhone,
        normalizedPhone: normalized,
        valid: true,
        countryCode: phoneNumber.country,
      };
    }
  } catch {
    // Fallback: If libphonenumber parsing fails but digits count is valid (10-15 digits), normalize directly
  }

  const digitsOnly = trimmed.replace(/\D/g, '');
  if (digitsOnly.length >= 10 && digitsOnly.length <= 15) {
    const normalizedFallback = digitsOnly.length === 10 ? `+91${digitsOnly}` : `+${digitsOnly}`;
    return {
      phone: rawPhone,
      normalizedPhone: normalizedFallback,
      valid: true,
    };
  }

  return {
    phone: rawPhone,
    valid: false,
    error: 'Invalid international phone number structure',
  };
}
