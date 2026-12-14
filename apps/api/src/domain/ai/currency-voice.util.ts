export interface CurrencyVoiceProfile {
  currency: string;
  locale: string;
  accentDirective: string;
  geminiVoiceName: string;
}

const VOICE_PROFILES: Record<string, CurrencyVoiceProfile> = {
  NGN: {
    currency: 'NGN',
    locale: 'en-NG',
    accentDirective: 'warm, natural Nigerian English accent with friendly, conversational Lagos cadence',
    geminiVoiceName: 'Kore',
  },
  GHS: {
    currency: 'GHS',
    locale: 'en-GH',
    accentDirective: 'warm, natural Ghanaian English accent with calm, friendly cadence',
    geminiVoiceName: 'Aoede',
  },
  USD: {
    currency: 'USD',
    locale: 'en-US',
    accentDirective: 'warm, natural American English accent like a thoughtful human companion',
    geminiVoiceName: 'Puck',
  },
  GBP: {
    currency: 'GBP',
    locale: 'en-GB',
    accentDirective: 'warm, natural British English accent with clear conversational warmth',
    geminiVoiceName: 'Charon',
  },
  EUR: {
    currency: 'EUR',
    locale: 'en-IE',
    accentDirective: 'warm, natural European English accent with calm conversational tone',
    geminiVoiceName: 'Aoede',
  },
  RUB: {
    currency: 'RUB',
    locale: 'ru-RU',
    accentDirective: 'natural Russian accent with warm, steady human cadence',
    geminiVoiceName: 'Fenrir',
  },
  JPY: {
    currency: 'JPY',
    locale: 'ja-JP',
    accentDirective: 'calm, polite Japanese-accented English with gentle human warmth',
    geminiVoiceName: 'Leda',
  },
  KES: {
    currency: 'KES',
    locale: 'en-KE',
    accentDirective: 'warm, natural Kenyan English accent with friendly conversational tone',
    geminiVoiceName: 'Kore',
  },
  ZAR: {
    currency: 'ZAR',
    locale: 'en-ZA',
    accentDirective: 'warm, natural South African English accent with friendly tone',
    geminiVoiceName: 'Puck',
  },
  CAD: {
    currency: 'CAD',
    locale: 'en-CA',
    accentDirective: 'warm, natural Canadian English accent with friendly human cadence',
    geminiVoiceName: 'Puck',
  },
};

export function getVoiceProfileForCurrency(currencyCode: string): CurrencyVoiceProfile {
  const code = (currencyCode || 'USD').trim().toUpperCase();
  return VOICE_PROFILES[code] ?? VOICE_PROFILES.USD;
}

/**
 * Wraps raw 16-bit mono PCM audio (from Gemini TTS at 24kHz) into a standard playable WAV buffer.
 */
export function wrapPcm16AsWav(pcmBuffer: Buffer, sampleRate = 24000, channels = 1): Buffer {
  const bitsPerSample = 16;
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]);
}
