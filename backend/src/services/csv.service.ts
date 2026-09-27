import { parse } from 'csv-parse/sync';
import { validateAndNormalizePhone } from '../utils/phone.js';
import { sanitizeCsvField } from '../utils/template.js';
import { env } from '../config/env.js';

export interface CsvRowPreview {
  rowIndex: number;
  raw: Record<string, string>;
  name: string;
  phone: string;
  normalizedPhone?: string;
  email?: string;
  customData: Record<string, string>;
  valid: boolean;
  errors: string[];
}

export interface CsvImportResult {
  total: number;
  valid: number;
  invalid: number;
  rows: CsvRowPreview[];
}

export class CsvService {
  public parseAndValidateCsv(csvContent: string | Buffer): CsvImportResult {
    const textContent = typeof csvContent === 'string' ? csvContent : csvContent.toString('utf-8');

    // Check size limit
    const sizeInMb = Buffer.byteLength(textContent, 'utf-8') / (1024 * 1024);
    if (sizeInMb > env.MAX_CSV_SIZE_MB) {
      throw new Error(`CSV file size exceeds the maximum allowed limit of ${env.MAX_CSV_SIZE_MB}MB`);
    }

    let records: Record<string, string>[];
    try {
      records = parse(textContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        relax_column_count: true,
      });
    } catch (err: any) {
      throw new Error(`Failed to parse CSV file: ${err.message}`);
    }

    if (!records || records.length === 0) {
      throw new Error('CSV file is empty or missing data rows');
    }

    if (records.length > env.MAX_CSV_ROWS) {
      throw new Error(`CSV row count (${records.length}) exceeds maximum limit of ${env.MAX_CSV_ROWS} rows`);
    }

    // Inspect headers of first record
    const headers = Object.keys(records[0]).map((h) => h.toLowerCase());
    const hasNameHeader = headers.some((h) => h.includes('name'));
    const hasPhoneHeader = headers.some((h) => h.includes('phone') || h.includes('mobile') || h.includes('number'));

    if (!hasPhoneHeader) {
      throw new Error("CSV must include a 'phone' or 'mobile' header column");
    }

    const rows: CsvRowPreview[] = [];
    let validCount = 0;
    let invalidCount = 0;

    records.forEach((row, idx) => {
      const rowErrors: string[] = [];

      // Find key matching 'name', 'phone', 'email' case-insensitively
      let nameVal = '';
      let phoneVal = '';
      let emailVal = '';
      const customData: Record<string, string> = {};

      Object.entries(row).forEach(([rawKey, val]) => {
        const keyLower = rawKey.trim().toLowerCase();
        const sanitizedVal = sanitizeCsvField(val ? val.toString().trim() : '');

        if (keyLower === 'name' || (!nameVal && keyLower.includes('name'))) {
          nameVal = sanitizedVal;
        } else if (keyLower === 'phone' || keyLower === 'mobile' || keyLower === 'number') {
          phoneVal = sanitizedVal;
        } else if (keyLower === 'email') {
          emailVal = sanitizedVal;
        } else {
          customData[rawKey.trim()] = sanitizedVal;
        }
      });

      // Default name if missing but phone is present
      if (!nameVal) {
        nameVal = 'Recipient';
      }

      // Validate Phone
      const phoneValidation = validateAndNormalizePhone(phoneVal);
      if (!phoneValidation.valid) {
        rowErrors.push(phoneValidation.error || 'Invalid phone number');
      }

      // Email validation if present
      if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        rowErrors.push('Invalid email format');
      }

      const isValid = rowErrors.length === 0;
      if (isValid) {
        validCount++;
      } else {
        invalidCount++;
      }

      rows.push({
        rowIndex: idx + 1,
        raw: row,
        name: nameVal,
        phone: phoneVal,
        normalizedPhone: phoneValidation.normalizedPhone,
        email: emailVal || undefined,
        customData,
        valid: isValid,
        errors: rowErrors,
      });
    });

    return {
      total: records.length,
      valid: validCount,
      invalid: invalidCount,
      rows,
    };
  }
}
