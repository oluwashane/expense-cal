import { formatMinorUnits } from '@expense-cal/shared';
import { describe, expect, it } from 'vitest';

describe('app-web shared money integration', () => {
  it('formats ledger minor units cleanly for dashboard cards', () => {
    expect(formatMinorUnits('25000000', 'NGN')).toBe('₦250,000.00');
    expect(formatMinorUnits('150000', 'USD')).toBe('$1,500.00');
  });
});
