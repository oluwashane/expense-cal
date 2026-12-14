import { useCallback, useEffect, useRef, useState } from 'react';
import { transcribeAudioRequest } from '@/api/ai.api';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((event: {
        results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => void)
    | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

export function useVoiceInput(
  onLiveTranscript: (text: string) => void,
  onFinalCommit?: (text: string) => void,
) {
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const silenceTimerRef = useRef<number | null>(null);
  const latestTextRef = useRef<string>('');
  const committedRef = useRef<boolean>(false);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const commitFinalIfReady = useCallback(() => {
    clearSilenceTimer();
    const finalText = latestTextRef.current.trim();
    if (finalText.length >= 2 && !committedRef.current) {
      committedRef.current = true;
      latestTextRef.current = '';
      onFinalCommit?.(finalText);
    }
  }, [clearSilenceTimer, onFinalCommit]);

  const stopAll = useCallback(() => {
    clearSilenceTimer();
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setListening(false);
  }, [clearSilenceTimer]);

  useEffect(() => stopAll, [stopAll]);

  const startMediaRecorderFallback = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setVoiceError('Microphone recording is not supported in this browser.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        mediaRecorderRef.current = null;
        if (blob.size < 200) return;

        setTranscribing(true);
        const reader = new FileReader();
        reader.onerror = () => {
          setVoiceError('Could not read recorded audio clip.');
          setTranscribing(false);
        };
        reader.onload = async () => {
          try {
            const [, base64 = ''] = String(reader.result || '').split(',');
            if (!base64) {
              setVoiceError('Recorded audio clip was empty — try speaking again.');
              return;
            }
            const res = await transcribeAudioRequest({ audioBase64: base64, mimeType });
            onLiveTranscript(res.transcript);
            onFinalCommit?.(res.transcript);
            setVoiceError(null);
          } catch (err) {
            setVoiceError(
              err instanceof Error
                ? err.message
                : 'Audio transcription timed out or failed — please try again.',
            );
          } finally {
            setTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setListening(true);
      setVoiceError(null);
    } catch {
      setVoiceError('Microphone access was denied. Allow mic permission in your browser bar.');
      setListening(false);
    }
  }, [onFinalCommit, onLiveTranscript]);

  const toggleVoice = useCallback(() => {
    setVoiceError(null);
    if (listening) {
      stopAll();
      commitFinalIfReady();
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;

    if (!Ctor) {
      void startMediaRecorderFallback();
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.continuous = false;
      rec.interimResults = true;
      latestTextRef.current = '';
      committedRef.current = false;

      rec.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript;
        }
        const cleaned = combined.trim();
        if (cleaned) {
          latestTextRef.current = cleaned;
          onLiveTranscript(cleaned);
          clearSilenceTimer();
          silenceTimerRef.current = window.setTimeout(() => {
            rec.stop();
          }, 1600);
        }
      };

      rec.onerror = (event) => {
        clearSilenceTimer();
        recognitionRef.current = null;
        setListening(false);
        const code = event.error ?? '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceError('Microphone permission denied. Allow mic access in your browser bar.');
        } else if (code === 'network') {
          void startMediaRecorderFallback();
        } else if (code === 'no-speech') {
          setVoiceError('No speech detected — tap Speak and talk naturally.');
        } else if (code !== 'aborted') {
          setVoiceError(`Voice recognition error (${code || 'unknown'}).`);
        }
      };

      rec.onend = () => {
        recognitionRef.current = null;
        setListening(false);
        commitFinalIfReady();
      };

      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      void startMediaRecorderFallback();
    }
  }, [clearSilenceTimer, commitFinalIfReady, listening, onLiveTranscript, startMediaRecorderFallback, stopAll]);

  return { listening, transcribing, voiceError, toggleVoice };
}
