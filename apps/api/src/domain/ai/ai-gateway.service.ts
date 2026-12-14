import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import {
  AccountType,
  IngestionChannel,
  IngestionStatus,
  LifeBucket,
  normalizeCurrencyCode,
} from '@expense-cal/shared';
import { createHash } from 'crypto';
import { Repository } from 'typeorm';
import { UserEntity } from '../../auth/entities/user.entity';
import { AccountsService } from '../accounts/accounts.service';
import { LedgerService } from '../ledger/ledger.service';
import { AiAccountContext, AiProviderAdapter } from './ai-provider.interface';
import {
  CaptureCsvDto,
  CaptureReceiptDto,
  CaptureTextDto,
  SpeakTextDto,
  TranscribeAudioDto,
} from './dto/capture.dto';
import { getVoiceProfileForCurrency, wrapPcm16AsWav } from './currency-voice.util';
import { IngestionDraftEntity, ProposedLedgerFlow } from './entities/ingestion-draft.entity';
import { scrubFinancialPii } from './pii-scrubber.util';
import { DeterministicFallbackProvider } from './providers/deterministic-fallback.provider';
import {
  AnthropicHttpProvider,
  GeminiHttpProvider,
  normalizeLifeBucket,
  OpenAiHttpProvider,
} from './providers/llm-http.providers';

@Injectable()
export class AiGatewayService {
  private readonly logger = new Logger(AiGatewayService.name);
  private readonly fallbackProvider = new DeterministicFallbackProvider();

  constructor(
    @InjectRepository(IngestionDraftEntity)
    private readonly draftRepo: Repository<IngestionDraftEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    private readonly accountsService: AccountsService,
    private readonly ledgerService: LedgerService,
    private readonly config: ConfigService,
  ) {}

  getActiveProviderName(): string {
    return this.resolveProvider().name;
  }

  private resolveProvider(): AiProviderAdapter {
    const preferred = this.config.get<string>('AI_DEFAULT_PROVIDER', 'gemini').toLowerCase();
    const geminiKey = this.config.get<string>('GEMINI_API_KEY', '').trim();
    const geminiModel = this.config.get<string>('GEMINI_MODEL', 'gemini-3.5-flash-lite').trim();
    const openaiKey = this.config.get<string>('OPENAI_API_KEY', '').trim();
    const anthropicKey = this.config.get<string>('ANTHROPIC_API_KEY', '').trim();

    if (preferred === 'gemini' && geminiKey) return new GeminiHttpProvider(geminiKey, geminiModel);
    if (preferred === 'openai' && openaiKey) return new OpenAiHttpProvider(openaiKey);
    if (preferred === 'anthropic' && anthropicKey) return new AnthropicHttpProvider(anthropicKey);

    if (geminiKey) return new GeminiHttpProvider(geminiKey, geminiModel);
    if (openaiKey) return new OpenAiHttpProvider(openaiKey);
    if (anthropicKey) return new AnthropicHttpProvider(anthropicKey);

    return this.fallbackProvider;
  }

  async captureText(userId: string, dto: CaptureTextDto): Promise<IngestionDraftEntity> {
    const scrubbed = scrubFinancialPii(dto.text.trim());
    const fingerprint = createHash('sha256')
      .update(`${userId}:${dto.channel ?? IngestionChannel.NATURAL_LANGUAGE}:${scrubbed}`)
      .digest('hex');

    const { accounts, baseCurrency } = await this.loadUserContext(userId);
    const provider = this.resolveProvider();

    let extraction;
    try {
      extraction = await provider.extractFromText(scrubbed, accounts, baseCurrency);
    } catch (err) {
      this.logger.warn(
        `Primary AI provider "${provider.name}" failed; falling back to deterministic parser: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
      extraction = await this.fallbackProvider.extractFromText(scrubbed, accounts, baseCurrency);
    }

    const proposedFlows = this.sanitizeProposedFlows(extraction.flows, accounts, baseCurrency);

    const draft = this.draftRepo.create({
      userId,
      channel: dto.channel ?? IngestionChannel.NATURAL_LANGUAGE,
      status: IngestionStatus.PENDING_REVIEW,
      rawInput: scrubbed,
      provider: extraction.provider,
      confidence: extraction.overallConfidence,
      fingerprint,
      proposedFlows,
      postedTransactionIds: [],
    });
    return this.draftRepo.save(draft);
  }

  async captureCsvStatement(
    userId: string,
    dto: CaptureCsvDto,
  ): Promise<{ draft: IngestionDraftEntity; parsedRows: number; skippedRows: number }> {
    const scrubbedCsv = scrubFinancialPii(dto.csvText.trim());
    const fingerprint = createHash('sha256')
      .update(`${userId}:CSV:${scrubbedCsv.slice(0, 4096)}`)
      .digest('hex');

    const { accounts, baseCurrency } = await this.loadUserContext(userId);
    const bankAcc =
      accounts.find((a) => a.type === AccountType.BANK) ??
      accounts.find((a) => a.type === AccountType.CASH_WALLET) ??
      accounts[0];
    const incomeAcc =
      accounts.find((a) => a.type === AccountType.INCOME_SOURCE) ?? bankAcc;
    const defaultExpAcc =
      accounts.find((a) => a.type === AccountType.EXPENSE_CATEGORY) ?? bankAcc;
    const leakExpAcc =
      accounts.find(
        (a) =>
          a.type === AccountType.EXPENSE_CATEGORY &&
          a.lifeBucket === LifeBucket.LEAKAGE_IMPULSE,
      ) ?? defaultExpAcc;

    const lines = scrubbedCsv
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length < 2) {
      throw new BadRequestException('CSV statement must include a header row and at least one transaction row.');
    }

    const splitCsvLine = (line: string): string[] => {
      const cells: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
          cells.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      cells.push(current.trim());
      return cells;
    };

    const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
    const descIdx = headers.findIndex((h) =>
      /desc|narration|memo|merchant|details|particular|name/.test(h),
    );
    const debitIdx = headers.findIndex((h) => /debit|withdraw|outflow|spent|dr/.test(h));
    const creditIdx = headers.findIndex((h) => /credit|deposit|inflow|received|cr/.test(h));
    const amountIdx = headers.findIndex((h) => /amount|value|total/.test(h));

    const parseNum = (raw?: string): number => {
      if (!raw) return 0;
      const cleaned = raw.replace(/[^0-9.-]/g, '');
      const val = Number.parseFloat(cleaned);
      return Number.isFinite(val) ? val : 0;
    };

    const proposedFlows: ProposedLedgerFlow[] = [];
    let skippedRows = 0;

    for (const line of lines.slice(1, 101)) {
      const cols = splitCsvLine(line);
      const description = (
        (descIdx >= 0 ? cols[descIdx] : cols[1] ?? cols[0]) || 'Bank Statement Entry'
      ).slice(0, 140);

      let debitVal = debitIdx >= 0 ? Math.abs(parseNum(cols[debitIdx])) : 0;
      let creditVal = creditIdx >= 0 ? Math.abs(parseNum(cols[creditIdx])) : 0;

      if (debitVal === 0 && creditVal === 0 && amountIdx >= 0) {
        const signed = parseNum(cols[amountIdx]);
        if (signed < 0) debitVal = Math.abs(signed);
        else if (signed > 0) creditVal = signed;
      }

      if (debitVal === 0 && creditVal === 0) {
        skippedRows += 1;
        continue;
      }

      const lowerDesc = description.toLowerCase();
      if (creditVal > 0 && debitVal === 0) {
        proposedFlows.push({
          description,
          debitAccountId: bankAcc.id,
          debitAccountName: bankAcc.name,
          creditAccountId: incomeAcc.id,
          creditAccountName: incomeAcc.name,
          amount: creditVal.toFixed(2),
          currency: baseCurrency,
          lifeBucket: LifeBucket.INCOME,
          confidence: 0.9,
          rationale: 'CSV statement credit inflow',
        });
      } else {
        const isFixed = /rent|electric|power|water|internet|starlink|wifi|insurance|school/.test(lowerDesc);
        const isLeak = /pos|atm|snacks|bet|impulse|shawarma|coffee|fee|charge|levy/.test(lowerDesc);
        const lifeBucket = isFixed
          ? LifeBucket.FIXED_OBLIGATION
          : isLeak
            ? LifeBucket.LEAKAGE_IMPULSE
            : LifeBucket.NEEDS;
        const targetExpAcc = isLeak ? leakExpAcc : defaultExpAcc;

        proposedFlows.push({
          description,
          debitAccountId: targetExpAcc.id,
          debitAccountName: targetExpAcc.name,
          creditAccountId: bankAcc.id,
          creditAccountName: bankAcc.name,
          amount: debitVal.toFixed(2),
          currency: baseCurrency,
          lifeBucket,
          confidence: 0.88,
          rationale: `CSV statement debit classified as ${lifeBucket}`,
        });
      }
    }

    if (proposedFlows.length === 0) {
      throw new BadRequestException(
        'No valid debit/credit rows found in CSV. Ensure columns include Description and Debit/Credit or Amount.',
      );
    }

    const draft = this.draftRepo.create({
      userId,
      channel: IngestionChannel.BANK_ALERT,
      status: IngestionStatus.PENDING_REVIEW,
      rawInput: `CSV Import (${dto.fileName ?? 'statement.csv'}): ${proposedFlows.length} transactions`,
      provider: 'deterministic-csv-parser',
      confidence: 0.9,
      fingerprint,
      proposedFlows,
      postedTransactionIds: [],
    });

    const saved = await this.draftRepo.save(draft);
    return { draft: saved, parsedRows: proposedFlows.length, skippedRows };
  }

  async captureReceipt(userId: string, dto: CaptureReceiptDto): Promise<IngestionDraftEntity> {
    const scrubbedHint = dto.hint ? scrubFinancialPii(dto.hint.trim()) : undefined;
    const fingerprint = createHash('sha256')
      .update(`${userId}:RECEIPT:${dto.imageBase64.slice(0, 512)}:${scrubbedHint ?? ''}`)
      .digest('hex');

    const { accounts, baseCurrency } = await this.loadUserContext(userId);
    const provider = this.resolveProvider();

    let extraction;
    try {
      extraction = await provider.extractFromImage(
        dto.imageBase64,
        dto.mimeType,
        scrubbedHint,
        accounts,
        baseCurrency,
      );
    } catch (err) {
      this.logger.warn(
        `Vision provider "${provider.name}" failed; falling back to hint parser: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
      extraction = await this.fallbackProvider.extractFromImage(
        dto.imageBase64,
        dto.mimeType,
        scrubbedHint,
        accounts,
        baseCurrency,
      );
    }

    const proposedFlows = this.sanitizeProposedFlows(extraction.flows, accounts, baseCurrency);

    const draft = this.draftRepo.create({
      userId,
      channel: IngestionChannel.RECEIPT_IMAGE,
      status: IngestionStatus.PENDING_REVIEW,
      rawInput: scrubbedHint || '[Receipt / Bank-Alert Image Uploaded]',
      provider: extraction.provider,
      confidence: extraction.overallConfidence,
      fingerprint,
      proposedFlows,
      postedTransactionIds: [],
    });
    return this.draftRepo.save(draft);
  }

  async listInbox(userId: string): Promise<IngestionDraftEntity[]> {
    return this.draftRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 30,
    });
  }

  async approveDraft(userId: string, draftId: string): Promise<IngestionDraftEntity> {
    const draft = await this.draftRepo.findOne({ where: { id: draftId, userId } });
    if (!draft) {
      throw new NotFoundException('Ingestion draft not found.');
    }
    if (draft.status !== IngestionStatus.PENDING_REVIEW) {
      throw new ConflictException(`Draft is already ${draft.status}.`);
    }
    if (draft.proposedFlows.length === 0) {
      throw new BadRequestException('Draft contains no valid transactions to post.');
    }

    const postedIds: string[] = [];
    for (let i = 0; i < draft.proposedFlows.length; i++) {
      const flow = draft.proposedFlows[i];
      const tx = await this.ledgerService.quickPostFlow(userId, {
        description: flow.description,
        debitAccountId: flow.debitAccountId,
        creditAccountId: flow.creditAccountId,
        amount: flow.amount,
        lifeBucket: flow.lifeBucket ?? undefined,
        idempotencyKey: `draft:${draft.id}:${i}`,
      });
      postedIds.push(tx.id);
    }

    draft.status = IngestionStatus.APPROVED;
    draft.postedTransactionIds = postedIds;
    return this.draftRepo.save(draft);
  }

  async rejectDraft(userId: string, draftId: string): Promise<IngestionDraftEntity> {
    const draft = await this.draftRepo.findOne({ where: { id: draftId, userId } });
    if (!draft) {
      throw new NotFoundException('Ingestion draft not found.');
    }
    draft.status = IngestionStatus.REJECTED;
    return this.draftRepo.save(draft);
  }

  async transcribeAudio(dto: TranscribeAudioDto): Promise<{ transcript: string; provider: string }> {
    const geminiKey = this.config.get<string>('GEMINI_API_KEY', '').trim();
    const openaiKey = this.config.get<string>('OPENAI_API_KEY', '').trim();

    if (geminiKey) {
      const primaryModel = this.config
        .get<string>('GEMINI_TRANSCRIBE_MODEL', 'gemini-2.5-flash')
        .trim();
      const modelsToTry = Array.from(
        new Set([primaryModel, 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash']),
      );
      const cleanMime = dto.mimeType.split(';')[0].trim() || 'audio/webm';
      let lastStatus = 500;

      for (const model of modelsToTry) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(20_000),
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      {
                        text: 'Transcribe this personal finance voice note verbatim. Return ONLY the plain transcript text with no markdown or commentary.',
                      },
                      { inline_data: { mime_type: cleanMime, data: dto.audioBase64 } },
                    ],
                  },
                ],
              }),
            },
          );
          if (!res.ok) {
            lastStatus = res.status;
            this.logger.warn(`Gemini audio transcription (${model}) returned ${res.status}`);
            continue;
          }
          const json = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const transcript = (json.candidates?.[0]?.content?.parts?.[0]?.text ?? '').trim();
          if (!transcript) {
            throw new BadRequestException('No speech could be transcribed from the audio clip.');
          }
          return { transcript, provider: model };
        } catch (err) {
          if (err instanceof BadRequestException) throw err;
          this.logger.warn(
            `Gemini audio transcription (${model}) error: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }

      throw new BadRequestException(`Gemini audio transcription failed (${lastStatus}).`);
    }

    if (openaiKey) {
      const bytes = Buffer.from(dto.audioBase64, 'base64');
      const form = new FormData();
      form.append('file', new Blob([bytes], { type: dto.mimeType }), 'voice.webm');
      form.append('model', 'whisper-1');

      const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${openaiKey}` },
        body: form,
      });
      if (!res.ok) {
        throw new BadRequestException(`OpenAI Whisper transcription failed (${res.status}).`);
      }
      const json = (await res.json()) as { text?: string };
      const transcript = (json.text ?? '').trim();
      if (!transcript) {
        throw new BadRequestException('No speech could be transcribed from the audio clip.');
      }
      return { transcript, provider: 'openai-whisper' };
    }

    throw new BadRequestException(
      'Server audio transcription requires GEMINI_API_KEY or OPENAI_API_KEY in apps/api/.env.',
    );
  }

  async synthesizeSpeech(
    userId: string,
    dto: SpeakTextDto,
  ): Promise<{ audioBase64: string; mimeType: string; locale: string; provider: string }> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    const currency = user?.baseCurrency ?? 'NGN';
    const profile = getVoiceProfileForCurrency(currency);
    const geminiKey = this.config.get<string>('GEMINI_API_KEY', '').trim();
    const openaiKey = this.config.get<string>('OPENAI_API_KEY', '').trim();

    // Strip markdown formatting so TTS never reads asterisks, hashes, or code ticks aloud
    const cleanText = dto.text
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[`*_#]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleanText) {
      throw new BadRequestException('No speakable text provided.');
    }

    if (geminiKey) {
      const configuredTts = this.config
        .get<string>('GEMINI_TTS_MODEL', 'gemini-2.5-flash-preview-tts')
        .trim();
      const ttsModelsToTry = Array.from(
        new Set([configuredTts, 'gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts']),
      );

      let lastStatus = 500;
      for (const ttsModel of ttsModelsToTry) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${ttsModel}:generateContent?key=${geminiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(20_000),
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      {
                        text: `Say in a ${profile.accentDirective}: ${cleanText}`,
                      },
                    ],
                  },
                ],
                generationConfig: {
                  responseModalities: ['AUDIO'],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: {
                        voiceName: profile.geminiVoiceName,
                      },
                    },
                  },
                },
              }),
            },
          );

          if (!res.ok) {
            lastStatus = res.status;
            this.logger.warn(`Gemini neural TTS (${ttsModel}) returned ${res.status}`);
            continue;
          }

          const json = (await res.json()) as {
            candidates?: Array<{
              content?: {
                parts?: Array<{
                  inlineData?: { mimeType?: string; data?: string };
                }>;
              };
            }>;
          };

          const audioPart = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
          const inline = audioPart?.inlineData;
          if (!inline?.data) {
            this.logger.warn(`Gemini neural TTS (${ttsModel}) returned empty audio`);
            continue;
          }

          const rawMime = (inline.mimeType || 'audio/L16;rate=24000').toLowerCase();
          if (rawMime.includes('l16') || rawMime.includes('pcm')) {
            const rateMatch = rawMime.match(/rate=(\d+)/);
            const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
            const wavBuf = wrapPcm16AsWav(Buffer.from(inline.data, 'base64'), sampleRate, 1);
            return {
              audioBase64: wavBuf.toString('base64'),
              mimeType: 'audio/wav',
              locale: profile.locale,
              provider: ttsModel,
            };
          }

          return {
            audioBase64: inline.data,
            mimeType: inline.mimeType || 'audio/wav',
            locale: profile.locale,
            provider: ttsModel,
          };
        } catch (err) {
          this.logger.warn(
            `Gemini neural TTS (${ttsModel}) error: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }

      if (!openaiKey) {
        throw new BadRequestException(`Gemini neural TTS failed (${lastStatus}).`);
      }
    }

    if (openaiKey) {
      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          model: 'tts-1',
          voice: 'alloy',
          input: cleanText,
          response_format: 'mp3',
        }),
      });
      if (!res.ok) {
        throw new BadRequestException(`OpenAI TTS failed (${res.status}).`);
      }
      const buf = Buffer.from(await res.arrayBuffer());
      return {
        audioBase64: buf.toString('base64'),
        mimeType: 'audio/mpeg',
        locale: profile.locale,
        provider: 'openai-tts-1',
      };
    }

    throw new BadRequestException('GEMINI_API_KEY or OPENAI_API_KEY is required for neural TTS.');
  }

  private async loadUserContext(
    userId: string,
  ): Promise<{ accounts: AiAccountContext[]; baseCurrency: string }> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    const rawAccounts = await this.accountsService.list(userId, false);
    const accounts: AiAccountContext[] = rawAccounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      currency: a.currency,
      lifeBucket: a.lifeBucket,
    }));
    return { accounts, baseCurrency: user.baseCurrency };
  }

  private sanitizeProposedFlows(
    flows: Array<{
      description: string;
      amount: string;
      currency: string;
      debitAccountId: string;
      creditAccountId: string;
      lifeBucket: unknown;
      confidence: number;
      rationale: string;
    }>,
    accounts: AiAccountContext[],
    baseCurrency: string,
  ): ProposedLedgerFlow[] {
    const accountMap = new Map(accounts.map((a) => [a.id, a]));
    const validated: ProposedLedgerFlow[] = [];

    for (const f of flows) {
      const debitAcc = accountMap.get(f.debitAccountId);
      const creditAcc = accountMap.get(f.creditAccountId);
      if (!debitAcc || !creditAcc || debitAcc.id === creditAcc.id) {
        continue;
      }
      if (!/^\d+(\.\d{1,2})?$/.test(String(f.amount)) || Number(f.amount) <= 0) {
        continue;
      }
      validated.push({
        description: String(f.description || 'AI Captured Entry').slice(0, 200),
        amount: Number(f.amount).toFixed(2),
        currency: normalizeCurrencyCode(f.currency || baseCurrency),
        debitAccountId: debitAcc.id,
        debitAccountName: debitAcc.name,
        creditAccountId: creditAcc.id,
        creditAccountName: creditAcc.name,
        lifeBucket: normalizeLifeBucket(f.lifeBucket),
        confidence: Math.min(1, Math.max(0, Number(f.confidence) || 0.8)),
        rationale: String(f.rationale || '').slice(0, 240),
      });
    }

    return validated;
  }
}
