import { Term } from '../types';

// Voice command patterns
const COMMANDS: Array<{ pattern: RegExp; command: string }> = [
  { pattern: /classvoice,?\s*start\s*(transcription)?/i, command: 'start' },
  { pattern: /classvoice,?\s*stop\s*(transcription)?/i, command: 'stop' },
  { pattern: /classvoice,?\s*mark\s*(this\s*)?(definition|explanation|important)?/i, command: 'mark' },
  { pattern: /classvoice,?\s*review/i, command: 'review' },
  { pattern: /classvoice,?\s*save/i, command: 'save' },
];

export function detectVoiceCommand(text: string): string | null {
  for (const { pattern, command } of COMMANDS) {
    if (pattern.test(text)) return command;
  }
  return null;
}

export function stripVoiceCommand(text: string): string {
  let result = text;
  for (const { pattern } of COMMANDS) {
    result = result.replace(pattern, '').trim();
  }
  return result;
}

// Highlight terms in text – returns JSX-like data
export function highlightTermsInText(text: string, terms: Term[]): Array<{ text: string; isTerm: boolean; term?: Term }> {
  if (!terms.length) return [{ text, isTerm: false }];

  const result: Array<{ text: string; isTerm: boolean; term?: Term }> = [];
  let remaining = text;
  let pos = 0;

  // Build sorted list of matches
  const matches: Array<{ start: number; end: number; term: Term }> = [];
  const lowerText = text.toLowerCase();

  for (const term of terms) {
    const lowerTerm = term.term.toLowerCase();
    let idx = 0;
    while (true) {
      const found = lowerText.indexOf(lowerTerm, idx);
      if (found === -1) break;
      const before = found === 0 || /\W/.test(lowerText[found - 1]);
      const after = found + lowerTerm.length >= lowerText.length || /\W/.test(lowerText[found + lowerTerm.length]);
      if (before && after) {
        matches.push({ start: found, end: found + term.term.length, term });
      }
      idx = found + 1;
    }
  }

  // Sort matches by position, remove overlaps
  matches.sort((a, b) => a.start - b.start);
  const filtered: typeof matches = [];
  let lastEnd = 0;
  for (const m of matches) {
    if (m.start >= lastEnd) {
      filtered.push(m);
      lastEnd = m.end;
    }
  }

  let cursor = 0;
  for (const m of filtered) {
    if (cursor < m.start) {
      result.push({ text: text.slice(cursor, m.start), isTerm: false });
    }
    result.push({ text: text.slice(m.start, m.end), isTerm: true, term: m.term });
    cursor = m.end;
  }
  if (cursor < text.length) {
    result.push({ text: text.slice(cursor), isTerm: false });
  }

  return result;
}

export function getLanguageLabel(code: string): string {
  const map: Record<string, string> = {
    'en-IN': 'English',
    'ta-IN': 'Tamil',
    'en-US': 'English',
    'en-GB': 'English',
  };
  return map[code] || code;
}

export const SUPPORTED_SUBJECTS = [
  'Biomedical Engineering',
  'Computer Science',
  'Physics',
  'Mathematics',
  'Chemistry',
  'Electronics',
  'Mechanical Engineering',
  'General',
];

export const SUPPORTED_LANGUAGES = [
  { code: 'en-IN', label: 'English' },
  { code: 'ta-IN', label: 'Tamil' },
];

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatVttTime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.round((seconds - Math.floor(seconds)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function segmentsToVtt(segments: Array<{ start?: number; end?: number; text: string }>): string {
  const lines = ['WEBVTT', ''];
  segments.forEach((seg, idx) => {
    const start = seg.start ?? idx * 3;
    const end = seg.end ?? start + 3;
    lines.push(`${idx + 1}`);
    lines.push(`${formatVttTime(start)} --> ${formatVttTime(end)}`);
    lines.push(seg.text);
    lines.push('');
  });
  return lines.join('\n');
}
