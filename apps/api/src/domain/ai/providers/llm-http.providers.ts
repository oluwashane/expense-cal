import { LifeBucket } from '@expense-cal/shared';
import {
  AiAccountContext,
  AiExtractionResult,
  AiProviderAdapter,
  RawExtractedFlow,
} from '../ai-provider.interface';

function buildExtractionPrompt(accounts: AiAccountContext[], baseCurrency: string): string {
  const accountList = accounts
    .map((a) => `- id="${a.id}" name="${a.name}" type=${a.type} currency=${a.currency}`)
    .join('\n');

  return [
    'You are an institutional double-entry financial transaction extractor.',
    `Default currency: ${baseCurrency}.`,
    'Available user accounts (ONLY use these exact account IDs):',
    accountList,
    'Rules:',
    '1. Extract every financial event as a balanced DEBIT + CREDIT pair.',
    '2. ATM/Cash withdrawals MUST be DEBIT Cash Wallet, CREDIT Bank Account.',
    '3. Gig/salary inflows MUST be DEBIT Bank Account, CREDIT Income account.',
    '4. Never invent amounts. Return strictly valid JSON with shape:',
    '{"flows":[{"description":"string","amount":"1250.00","currency":"NGN","debitAccountId":"uuid","creditAccountId":"uuid","lifeBucket":"NEEDS|WANTS|FIXED_OBLIGATION|LEAKAGE_IMPULSE|INVESTMENT|GOAL_FUND|INCOME|TRANSFER","confidence":0.92,"rationale":"short reason"}]}',
  ].join('\n');
}

function parseJsonFlows(text: string, provider: string): AiExtractionResult {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  const parsed = JSON.parse(cleaned) as { flows?: RawExtractedFlow[] };
  const flows = Array.isArray(parsed.flows) ? parsed.flows : [];
  const overallConfidence =
    flows.length > 0
      ? Number(
          (flows.reduce((s, f) => s + (Number(f.confidence) || 0.8), 0) / flows.length).toFixed(2),
        )
      : 0.5;
  return { provider, overallConfidence, flows };
}

export class GeminiHttpProvider implements AiProviderAdapter {
  readonly name = 'gemini';
  constructor(
    private readonly apiKey: string,
    private readonly model = 'gemini-3.5-flash-lite',
  ) {}

  async extractFromText(
    scrubbedText: string,
    accounts: AiAccountContext[],
    baseCurrency: string,
  ): Promise<AiExtractionResult> {
    const prompt = `${buildExtractionPrompt(accounts, baseCurrency)}\n\nInput:\n${scrubbedText}`;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
        }),
      },
    );
    if (!res.ok) {
      throw new Error(`Gemini API failed (${res.status})`);
    }
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const content = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '{"flows":[]}';
    return parseJsonFlows(content, this.name);
  }

  async extractFromImage(
    base64Data: string,
    mimeType: string,
    optionalHint: string | undefined,
    accounts: AiAccountContext[],
    baseCurrency: string,
  ): Promise<AiExtractionResult> {
    const prompt = `${buildExtractionPrompt(accounts, baseCurrency)}\nExtract all receipt or bank-alert transactions from this image.${optionalHint ? ` Context: ${optionalHint}` : ''}`;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
        }),
      },
    );
    if (!res.ok) {
      throw new Error(`Gemini Vision API failed (${res.status})`);
    }
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const content = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '{"flows":[]}';
    return parseJsonFlows(content, this.name);
  }
}

export class OpenAiHttpProvider implements AiProviderAdapter {
  readonly name = 'openai';
  constructor(private readonly apiKey: string) {}

  async extractFromText(
    scrubbedText: string,
    accounts: AiAccountContext[],
    baseCurrency: string,
  ): Promise<AiExtractionResult> {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: buildExtractionPrompt(accounts, baseCurrency) },
          { role: 'user', content: scrubbedText },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenAI API failed (${res.status})`);
    }
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return parseJsonFlows(json.choices?.[0]?.message?.content ?? '{"flows":[]}', this.name);
  }

  async extractFromImage(
    base64Data: string,
    mimeType: string,
    optionalHint: string | undefined,
    accounts: AiAccountContext[],
    baseCurrency: string,
  ): Promise<AiExtractionResult> {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: buildExtractionPrompt(accounts, baseCurrency) },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Extract receipt/bank-alert transactions.${optionalHint ? ` Note: ${optionalHint}` : ''}`,
              },
              { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64Data}` } },
            ],
          },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`OpenAI Vision API failed (${res.status})`);
    }
    const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    return parseJsonFlows(json.choices?.[0]?.message?.content ?? '{"flows":[]}', this.name);
  }
}

export class AnthropicHttpProvider implements AiProviderAdapter {
  readonly name = 'anthropic';
  constructor(private readonly apiKey: string) {}

  async extractFromText(
    scrubbedText: string,
    accounts: AiAccountContext[],
    baseCurrency: string,
  ): Promise<AiExtractionResult> {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-latest',
        max_tokens: 1024,
        system: buildExtractionPrompt(accounts, baseCurrency),
        messages: [{ role: 'user', content: scrubbedText }],
      }),
    });
    if (!res.ok) {
      throw new Error(`Anthropic API failed (${res.status})`);
    }
    const json = (await res.json()) as { content?: Array<{ text?: string }> };
    return parseJsonFlows(json.content?.[0]?.text ?? '{"flows":[]}', this.name);
  }

  async extractFromImage(
    base64Data: string,
    mimeType: string,
    optionalHint: string | undefined,
    accounts: AiAccountContext[],
    baseCurrency: string,
  ): Promise<AiExtractionResult> {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-latest',
        max_tokens: 1024,
        system: buildExtractionPrompt(accounts, baseCurrency),
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: { type: 'base64', media_type: mimeType, data: base64Data },
              },
              {
                type: 'text',
                text: `Extract receipt/bank-alert transactions as JSON.${optionalHint ? ` Note: ${optionalHint}` : ''}`,
              },
            ],
          },
        ],
      }),
    });
    if (!res.ok) {
      throw new Error(`Anthropic Vision API failed (${res.status})`);
    }
    const json = (await res.json()) as { content?: Array<{ text?: string }> };
    return parseJsonFlows(json.content?.[0]?.text ?? '{"flows":[]}', this.name);
  }
}

export function normalizeLifeBucket(value: unknown): LifeBucket | null {
  if (typeof value === 'string' && Object.values(LifeBucket).includes(value as LifeBucket)) {
    return value as LifeBucket;
  }
  return null;
}
