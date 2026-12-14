export interface CurrencyMeta {
  code: string;
  name: string;
  symbol: string;
  minorUnits: number;
}

export const SUPPORTED_CURRENCIES: Record<string, CurrencyMeta> = {
  NGN: { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', minorUnits: 2 },
  USD: { code: 'USD', name: 'US Dollar', symbol: '$', minorUnits: 2 },
  EUR: { code: 'EUR', name: 'Euro', symbol: '€', minorUnits: 2 },
  GBP: { code: 'GBP', name: 'British Pound', symbol: '£', minorUnits: 2 },
  CAD: { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', minorUnits: 2 },
  GHS: { code: 'GHS', name: 'Ghanaian Cedi', symbol: '₵', minorUnits: 2 },
  KES: { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', minorUnits: 2 },
  ZAR: { code: 'ZAR', name: 'South African Rand', symbol: 'R', minorUnits: 2 },
  JPY: { code: 'JPY', name: 'Japanese Yen', symbol: '¥', minorUnits: 0 },
};

export function normalizeCurrencyCode(code: string): string {
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(normalized)) {
    throw new Error(`Invalid ISO-4217 currency code: "${code}"`);
  }
  return normalized;
}

export function getCurrencyMeta(code: string): CurrencyMeta {
  const normalized = normalizeCurrencyCode(code);
  return (
    SUPPORTED_CURRENCIES[normalized] ?? {
      code: normalized,
      name: normalized,
      symbol: `${normalized} `,
      minorUnits: 2,
    }
  );
}
