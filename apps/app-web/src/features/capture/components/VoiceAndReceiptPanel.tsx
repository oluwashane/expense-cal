import { IngestionChannel } from '@expense-cal/shared';
import { Mic, MicOff, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useCaptureReceiptMutation, useCaptureTextMutation } from '@/queries/ai.queries';

type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function VoiceAndReceiptPanel() {
  const textMutation = useCaptureTextMutation();
  const receiptMutation = useCaptureReceiptMutation();
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');
  const [receiptHint, setReceiptHint] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const startVoiceCapture = () => {
    setVoiceError(null);
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceError('Browser speech recognition is unavailable here — type your note in the box.');
      return;
    }

    const recognition = new Ctor();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      setVoiceNote(transcript);
      if (transcript.trim().length >= 3) {
        textMutation.mutate({ text: transcript, channel: IngestionChannel.VOICE_NOTE });
      }
    };
    recognition.onerror = () => {
      setListening(false);
      setVoiceError('Could not capture audio. Check microphone permissions.');
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const [, base64 = ''] = result.split(',');
      if (!base64) return;
      receiptMutation.mutate({
        imageBase64: base64,
        mimeType: file.type || 'image/jpeg',
        hint: receiptHint.trim() || undefined,
      });
      setReceiptHint('');
      if (fileRef.current) fileRef.current.value = '';
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <section className="bg-card border border-border rounded-sm p-5 space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Voice Note Logging</h2>
        <p className="text-xs text-muted-foreground">
          Tap and speak naturally (e.g. “Spent 15k on Uber and withdrew 30k cash”).
        </p>
        <button
          type="button"
          onClick={startVoiceCapture}
          disabled={listening || textMutation.isPending}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-medium bg-primary text-primary-foreground rounded-sm disabled:opacity-50"
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          {listening ? 'Listening...' : 'Start Voice Note'}
        </button>
        {voiceNote && (
          <p className="text-xs text-muted-foreground">Captured: “{voiceNote}”</p>
        )}
        {voiceError && <p className="text-xs text-destructive">{voiceError}</p>}
      </section>

      <section className="bg-card border border-border rounded-sm p-5 space-y-3">
        <h2 className="text-sm font-semibold text-foreground">Receipt / Bank-Alert Image OCR</h2>
        <p className="text-xs text-muted-foreground">
          Upload a receipt photo or bank alert screenshot. Works with Gemini/OpenAI/Anthropic Vision
          when an API key is configured, or with an optional text hint locally.
        </p>
        <input
          type="text"
          value={receiptHint}
          onChange={(e) => setReceiptHint(e.target.value)}
          placeholder="Optional note (e.g. Fuel receipt 18500 NGN)"
          className="w-full px-3 py-2 text-xs bg-background text-foreground border border-input rounded-sm"
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={receiptMutation.isPending}
          className="w-full inline-flex items-center justify-center gap-2 py-2 text-sm font-medium bg-card border border-border text-foreground rounded-sm hover:bg-secondary disabled:opacity-50"
        >
          <Upload className="w-4 h-4" />
          {receiptMutation.isPending ? 'Scanning Receipt...' : 'Upload Receipt / Alert Image'}
        </button>
        {receiptMutation.error && (
          <p className="text-xs text-destructive">{receiptMutation.error.message}</p>
        )}
      </section>
    </div>
  );
}
