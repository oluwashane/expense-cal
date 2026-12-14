import { getCurrencyMeta, normalizeCurrencyCode } from './currencies';

/** Fixed-point scale for FX rates: 1.000000 === 1_000_000n */
export const FX_RATE_SCALE = 1_000_000n;

/**
 * Parse a decimal major-unit string (e.g., "1250.50") into integer minor units (125050n)
 * without ever touching IEEE-754 floating point arithmetic.
 */
export function parseMajorToMinor(majorInput: string, currencyCode: string): bigint {
  const meta = getCurrencyMeta(currencyCode);
  const trimmed = majorInput.trim().replace(/,/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error(`Invalid monetary amount: "${majorInput}"`);
  }

  const isNegative = trimmed.startsWith('-');
  const unsigned = isNegative ? trimmed.slice(1) : trimmed;
  const [wholePart, fracPart = ''] = unsigned.split('.');

  if (fracPart.length > meta.minorUnits) {
    throw new Error(
      `Amount "${majorInput}" exceeds ${meta.minorUnits} decimal places for ${meta.code}`,
    );
  }

  const paddedFrac = fracPart.padEnd(meta.minorUnits, '0');
  const combined = BigInt(`${wholePart}${paddedFrac}`);
  return isNegative ? -combined : combined;
}

/**
 * Parse a decimal FX rate string (e.g., "1625.50") into 6-decimal fixed-point bigint.
 */
export function parseFxRateToScaled(rateInput: string): bigint {
  const trimmed = rateInput.trim().replace(/,/g, '');
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error(`Invalid FX rate: "${rateInput}"`);
  }
  const [wholePart, fracPart = ''] = trimmed.split('.');
  if (fracPart.length > 6) {
    throw new Error(`FX rate "${rateInput}" exceeds 6 decimal places`);
  }
  const scaled = BigInt(`${wholePart}${fracPart.padEnd(6, '0')}`);
  if (scaled <= 0n) {
    throw new Error(`FX rate must be positive, got "${rateInput}"`);
  }
  return scaled;
}

/**
 * Convert minor units from `fromCurrency` to `toCurrency` using a 6-decimal scaled FX rate
 * representing (1 major unit of fromCurrency = rate major units of toCurrency).
 * Uses half-away-from-zero rounding.
 */
export function convertMinorUnits(
  amountMinor: bigint,
  fromCurrency: string,
  toCurrency: string,
  rateScaled: bigint,
): bigint {
  const fromMeta = getCurrencyMeta(normalizeCurrencyCode(fromCurrency));
  const toMeta = getCurrencyMeta(normalizeCurrencyCode(toCurrency));

  if (fromMeta.code === toMeta.code) {
    return amountMinor;
  }
  if (rateScaled <= 0n) {
    throw new Error('FX rateScaled must be positive');
  }

  const fromFactor = 10n ** BigInt(fromMeta.minorUnits);
  const toFactor = 10n ** BigInt(toMeta.minorUnits);

  const numerator = amountMinor * rateScaled * toFactor;
  const denominator = FX_RATE_SCALE * fromFactor;

  const isNegative = numerator < 0n;
  const absNum = isNegative ? -numerator : numerator;
  const rounded = (absNum + denominator / 2n) / denominator;
  return isNegative ? -rounded : rounded;
}

/**
 * Format integer minor units for display (e.g., 125050n NGN -> "₦1,250.50").
 */
export function formatMinorUnits(amountMinor: bigint | string, currencyCode: string): string {
  const value = typeof amountMinor === 'string' ? BigInt(amountMinor) : amountMinor;
  const meta = getCurrencyMeta(currencyCode);
  const isNegative = value < 0n;
  const absVal = isNegative ? -value : value;

  if (meta.minorUnits === 0) {
    const formattedWhole = absVal.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${isNegative ? '-' : ''}${meta.symbol}${formattedWhole}`;
  }

  const padded = absVal.toString().padStart(meta.minorUnits + 1, '0');
  const wholePart = padded.slice(0, -meta.minorUnits);
  const fracPart = padded.slice(-meta.minorUnits);
  const formattedWhole = wholePart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  return `${isNegative ? '-' : ''}${meta.symbol}${formattedWhole}.${fracPart}`;
}
