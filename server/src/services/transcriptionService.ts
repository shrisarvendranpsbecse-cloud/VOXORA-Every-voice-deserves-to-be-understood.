import { execFile } from 'child_process';
import path from 'path';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

export interface TranscribedSegment {
  start: number;
  end: number;
  text: string;
  confidence: number;
}

export interface TranscriptionResult {
  engine: string;
  language: string;
  fullText: string;
  segments: TranscribedSegment[];
}

async function tryFasterWhisper(audioPath: string, language?: string): Promise<TranscriptionResult | null> {
  const scriptPath = path.join(__dirname, '../../scripts/transcribe.py');
  const venvPython = path.join(__dirname, '../../../.venv-whisper/Scripts/python.exe');
  const pythonBins = process.platform === 'win32' ? [venvPython, 'py', 'python'] : ['python3', 'python'];

  for (const bin of pythonBins) {
    try {
      const { stdout } = await execFileAsync(bin, [scriptPath, audioPath, language || 'auto'], {
        timeout: 180000,
        maxBuffer: 10 * 1024 * 1024,
      });
      const parsed = JSON.parse(stdout.trim());
      if (parsed.error) {
        if (parsed.code === 'ENGINE_UNAVAILABLE') return null;
        throw new Error(parsed.error);
      }
      return parsed as TranscriptionResult;
    } catch (err: any) {
      // If binary not found or faster-whisper not installed, try next / fallback
      if (err.code === 'ENOENT' || err.status === 2) continue;
      if (err.stdout) {
        try {
          const parsed = JSON.parse(err.stdout.trim());
          if (parsed.code === 'ENGINE_UNAVAILABLE') return null;
          if (parsed.error) throw new Error(parsed.error);
        } catch {}
      }
      continue;
    }
  }
  return null;
}

async function tryWindowsSpeech(audioPath: string): Promise<TranscriptionResult> {
  const scriptPath = path.join(__dirname, '../../scripts/transcribe.ps1');
  const { stdout, stderr } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'RemoteSigned', '-File', scriptPath, '-AudioPath', audioPath],
    { timeout: 180000, maxBuffer: 10 * 1024 * 1024 }
  );

  const trimmed = stdout.trim();
  if (!trimmed) {
    throw new Error(stderr || 'Windows Speech Recognition returned no output.');
  }

  const parsed = JSON.parse(trimmed);
  if (parsed.error) {
    throw new Error(parsed.error);
  }
  return parsed as TranscriptionResult;
}

export async function transcribeAudioFile(audioPath: string, language?: string): Promise<TranscriptionResult> {
  // 1. Try faster-whisper (supports WAV, MP3, OGG, M4A, English & Tamil)
  const whisperResult = await tryFasterWhisper(audioPath, language);
  if (whisperResult) {
    return whisperResult;
  }

  // 2. Fallback on Windows for .wav files ONLY when language is English
  const isTamil = language && language.toLowerCase().startsWith('ta');
  if (isTamil) {
    throw new Error(
      'Tamil audio transcription requires faster-whisper (.venv-whisper). ' +
      'Windows built-in SpeechRecognitionEngine only supports English (en-US) and cannot transcribe Tamil.'
    );
  }

  const ext = path.extname(audioPath).toLowerCase();
  if (process.platform === 'win32' && ext === '.wav') {
    return await tryWindowsSpeech(audioPath);
  }

  // 3. Honest error if no engine can handle this format
  throw new Error(
    `Transcription engine unavailable for ${ext || 'this'} files. ` +
    `Install Python faster-whisper ("pip install faster-whisper") for MP3/WAV/Tamil support, ` +
    `or upload a .wav file on Windows to use the built-in offline recognizer.`
  );
}
