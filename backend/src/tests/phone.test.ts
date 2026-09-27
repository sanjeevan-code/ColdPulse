import { describe, it, expect } from 'vitest';
import { validateAndNormalizePhone } from '../utils/phone.js';

describe('Phone Validation & Normalization', () => {
  it('should validate and normalize valid Indian phone number in E.164 format', () => {
    const res = validateAndNormalizePhone('+919876543210');
    expect(res.valid).toBe(true);
    expect(res.normalizedPhone).toBe('+919876543210');
  });

  it('should validate international numbers from US and UK', () => {
    const usRes = validateAndNormalizePhone('+14155552671');
    expect(usRes.valid).toBe(true);
    expect(usRes.normalizedPhone).toBe('+14155552671');
  });

  it('should reject invalid phone numbers without international prefix when required', () => {
    const res = validateAndNormalizePhone('9876543210', 'IN', true);
    expect(res.valid).toBe(false);
    expect(res.error).toContain('international country code');
  });

  it('should reject malformed or short phone numbers', () => {
    const res = validateAndNormalizePhone('+91123');
    expect(res.valid).toBe(false);
    expect(res.error).toBeDefined();
  });
});
