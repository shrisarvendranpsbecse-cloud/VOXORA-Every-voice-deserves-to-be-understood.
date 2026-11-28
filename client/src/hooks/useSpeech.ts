import { useState, useCallback, useRef, useEffect } from 'react';
import { detectVoiceCommand, stripVoiceCommand } from '../lib/utils';

export type SpeechStatus = 'idle' | 'requesting' | 'active' | 'paused' | 'error' | 'unsupported';

interface UseSpeechOptions {
  language: string;
  onTranscript: (text: string, isFinal: boolean, confidence?: number) => void;
  onCommand?: (command: string) => void;
  onError?: (message: string) => void;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySpeechRecognition = any;

declare global {
  interface Window {
    SpeechRecognition: AnySpeechRecognition;
    webkitSpeechRecognition: AnySpeechRecognition;
  }
}

export function useSpeech({ language, onTranscript, onCommand, onError }: UseSpeechOptions) {
  const [status, setStatus] = useState<SpeechStatus>('idle');
  const recognitionRef = useRef<AnySpeechRecognition | null>(null);
  const restartRef = useRef(false);

  const isSupported = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const start = useCallback(() => {
    if (!isSupported) {
      setStatus('unsupported');
      onError?.('Web Speech API is not supported in this browser. Please use Chrome on Android or Desktop.');
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.lang = language;
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;

    setStatus('requesting');

    rec.onstart = () => {
      setStatus('active');
    };

    rec.onresult = (event: any) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript.trim();
        const confidence = result[0].confidence;
        const isFinal = result.isFinal;

        if (isFinal) {
          // Check for voice commands first
          const command = detectVoiceCommand(text);
          if (command) {
            onCommand?.(command);
          } else {
            const cleaned = stripVoiceCommand(text);
            if (cleaned) {
              onTranscript(cleaned, true, confidence);
            }
          }
        } else {
          onTranscript(text, false, confidence);
        }
      }
    };

    rec.onerror = (event: any) => {
      console.error('[Speech] Error:', event.error);
      let msg = 'Speech recognition error';
      switch (event.error) {
        case 'not-allowed':
          msg = 'Microphone access denied. Please allow microphone access and try again.';
          setStatus('error');
          break;
        case 'no-speech':
          msg = 'No speech detected. Make sure your microphone is working.';
          break;
        case 'audio-capture':
          msg = 'No microphone detected. Please connect a microphone and try again.';
          setStatus('error');
          break;
        case 'network':
          msg = 'Network error during speech recognition. Check your internet connection.';
          break;
        case 'service-not-allowed':
          msg = 'Speech recognition service not allowed. Try using HTTPS.';
          setStatus('error');
          break;
        default:
          msg = `Speech recognition error: ${event.error}`;
      }
      onError?.(msg);
    };

    rec.onend = () => {
      if (restartRef.current) {
        try { rec.start(); } catch (e) { /* ignore */ }
      } else {
        setStatus('idle');
      }
    };

    recognitionRef.current = rec;
    restartRef.current = true;
    try {
      rec.start();
    } catch (e: any) {
      setStatus('error');
      onError?.(`Could not start recognition: ${e.message}`);
    }
  }, [language, onTranscript, onCommand, onError, isSupported]);

  const stop = useCallback(() => {
    restartRef.current = false;
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setStatus('idle');
  }, []);

  useEffect(() => {
    return () => {
      restartRef.current = false;
      recognitionRef.current?.stop();
    };
  }, []);

  return { status, start, stop, isSupported };
}
