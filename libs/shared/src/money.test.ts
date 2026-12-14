import { describe, expect, it } from 'vitest';
import {
  convertMinorUnits,
  formatMinorUnits,
  parseFxRateToScaled,
  parseMajorToMinor,
} from './money';

describe('money utilities (zero floating-point drift)', () => {
  it('parses decimal major units to exact integer minor units', () => {
    expect(parseMajorToMinor('1250.50', 'NGN')).toBe(125050n);
    expect(parseMajorToMinor('0.1', 'USD')).toBe(10n);
    expect(parseMajorToMinor('0.2', 'USD')).toBe(20n);
    expect(parseMajorToMinor('0.1', 'USD') + parseMajorToMinor('0.2', 'USD')).toBe(30n);
    expect(parseMajorToMinor('50,000', 'NGN')).toBe(5000000n);
    expect(parseMajorToMinor('1500', 'JPY')).toBe(1500n);
  });

  it('rejects invalid amounts and excessive precision', () => {
    expect(() => parseMajorToMinor('10.123', 'USD')).toThrow();
    expect(() => parseMajorToMinor('10.5', 'JPY')).toThrow();
    expect(() => parseMajorToMinor('abc', 'NGN')).toThrow();
  });

  it('converts multi-currency minor units accurately with 6-decimal FX rates', () => {
    const rateUsdToNgn = parseFxRateToScaled('1625.50');
    // $1,500.00 gig at 1,625.50 NGN/USD = ₦2,438,250.00 (243825000 kobo)
    expect(convertMinorUnits(150000n, 'USD', 'NGN', rateUsdToNgn)).toBe(243825000n);
    // Same currency returns exact amount
    expect(convertMinorUnits(50000n, 'NGN', 'NGN', 1_000_000n)).toBe(50000n);
  });

  it('formats minor units with currency symbols and grouping', () => {
    expect(formatMinorUnits(243825000n, 'NGN')).toBe('₦2,438,250.00');
    expect(formatMinorUnits(-150050n, 'USD')).toBe('-$1,500.50');
    expect(formatMinorUnits(5n, 'USD')).toBe('$0.05');
    expect(formatMinorUnits(12000n, 'JPY')).toBe('¥12,000');
  });
});
