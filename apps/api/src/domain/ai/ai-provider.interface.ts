import { AccountType, LifeBucket } from '@expense-cal/shared';

export interface AiAccountContext {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  lifeBucket: LifeBucket | null;
}

export interface RawExtractedFlow {
  description: string;
  amount: string;
  currency: string;
  debitAccountId: string;
  creditAccountId: string;
  lifeBucket: LifeBucket | null;
  confidence: number;
  rationale: string;
}

export interface AiExtractionResult {
  provider: string;
  overallConfidence: number;
  flows: RawExtractedFlow[];
}

export interface AiProviderAdapter {
  readonly name: string;
  extractFromText(
    scrubbedText: string,
    accounts: AiAccountContext[],
    baseCurrency: string,
  ): Promise<AiExtractionResult>;
  extractFromImage(
    base64Data: string,
    mimeType: string,
    optionalHint: string | undefined,
    accounts: AiAccountContext[],
    baseCurrency: string,
  ): Promise<AiExtractionResult>;
}
