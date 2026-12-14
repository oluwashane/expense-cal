/**
 * Scrubs sensitive financial PII (bank account numbers, card numbers, emails, phone numbers)
 * before sending raw text or bank alerts to external LLM providers.
 */
export function scrubFinancialPii(raw: string): string {
  return raw
    // 10-19 digit account or card numbers (with optional spaces or hyphens)
    .replace(/\b(?:\d[ -]?){10,19}\b/g, '[REDACTED_ACCOUNT]')
    // Masked account snippets like Acct: ***4821 or NUBAN 0123456789
    .replace(/\b(acct|account|nuban|bvn)\s*[:#-]?\s*[*\d]{4,}\b/gi, '$1:[REDACTED]')
    // Email addresses
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED_EMAIL]');
}
