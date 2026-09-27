import { describe, it, expect } from 'vitest';
import { CsvService } from '../services/csv.service.js';

describe('CSV Service', () => {
  const csvService = new CsvService();

  it('should parse valid CSV content and normalize phone numbers', () => {
    const csvData = `name,phone,email,course,date
Sanjeev,+919876543210,sanjeev@example.com,B.Sc Computer Science,26-09-2026
Alice,+919123456789,alice@example.com,B.Tech IT,27-09-2026`;

    const result = csvService.parseAndValidateCsv(csvData);
    expect(result.total).toBe(2);
    expect(result.valid).toBe(2);
    expect(result.invalid).toBe(0);
    expect(result.rows[0].normalizedPhone).toBe('+919876543210');
    expect(result.rows[0].customData.course).toBe('B.Sc Computer Science');
  });

  it('should separate invalid rows when phone format is wrong', () => {
    const csvData = `name,phone,email
Valid User,+919876543210,user1@test.com
Invalid User,12345,user2@test.com`;

    const result = csvService.parseAndValidateCsv(csvData);
    expect(result.total).toBe(2);
    expect(result.valid).toBe(1);
    expect(result.invalid).toBe(1);
    expect(result.rows[1].valid).toBe(false);
  });

  it('should protect against CSV formula injection', () => {
    const csvData = `name,phone,custom_formula
Hacker,+919876543210,=SUM(1+1)`;

    const result = csvService.parseAndValidateCsv(csvData);
    expect(result.rows[0].customData.custom_formula).toBe("'=SUM(1+1)");
  });
});
