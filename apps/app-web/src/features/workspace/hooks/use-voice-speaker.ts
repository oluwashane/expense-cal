import { useCallback, useEffect, useRef, useState } from 'react';
import { speakTextRequest } from '@/api/ai.api';

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[`*_#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function useVoiceSpeaker() {
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const speakSeqRef = useRef(0);

  const cleanupAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    speakSeqRef.current += 1;
    cleanupAudio();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, [cleanupAudio]);

  useEffect(() => stopSpeaking, [stopSpeaking]);

  const speakWithBrowserFallback = useCallback((text: string, seq: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    if (speakSeqRef.current !== seq) return;

    const cleaned = cleanTextForSpeech(text);
    if (!cleaned) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.rate = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => /natural|neural|google.*english/i.test(v.name) && v.lang.startsWith('en')) ??
      voices.find((v) => v.lang.startsWith('en'));
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    utterance.onstart = () => {
      if (speakSeqRef.current === seq) setSpeaking(true);
    };
    utterance.onend = () => {
      if (speakSeqRef.current === seq) setSpeaking(false);
    };
    utterance.onerror = () => {
      if (speakSeqRef.current === seq) setSpeaking(false);
    };
    window.speechSynthesis.speak(utterance);
  }, []);

  const speak = useCallback(
    (text: string) => {
      const cleaned = cleanTextForSpeech(text);
      if (!voiceReplyEnabled || !cleaned) {
        return;
      }
      stopSpeaking();
      const seq = speakSeqRef.current;
      setSpeaking(true);

      void speakTextRequest(cleaned)
        .then((res) => {
          if (speakSeqRef.current !== seq) return;
          cleanupAudio();
          const url = base64ToBlobUrl(res.audioBase64, res.mimeType);
          objectUrlRef.current = url;
          const audio = new Audio(url);
          audioRef.current = audio;
          audio.onended = () => {
            if (speakSeqRef.current === seq) {
              cleanupAudio();
              setSpeaking(false);
            }
          };
          audio.onerror = () => {
            if (speakSeqRef.current === seq) {
              cleanupAudio();
              setSpeaking(false);
              speakWithBrowserFallback(cleaned, seq);
            }
          };
          return audio.play();
        })
        .catch(() => {
          if (speakSeqRef.current !== seq) return;
          setSpeaking(false);
          speakWithBrowserFallback(cleaned, seq);
        });
    },
    [cleanupAudio, speakWithBrowserFallback, stopSpeaking, voiceReplyEnabled],
  );

  const toggleVoiceReply = useCallback(() => {
    setVoiceReplyEnabled((prev) => {
      if (prev) stopSpeaking();
      return !prev;
    });
  }, [stopSpeaking]);

  return { voiceReplyEnabled, speaking, speak, stopSpeaking, toggleVoiceReply };
}
