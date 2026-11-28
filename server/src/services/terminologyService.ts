// Subject-aware terminology matching service
import { prisma } from '../prismaClient';

interface TermMatch {
  term: string;
  definition: string;
  indices: Array<[number, number]>;
}

export async function findTermsInText(text: string, subject: string): Promise<TermMatch[]> {
  const terms = await prisma.term.findMany({
    where: { subject },
  });

  const matches: TermMatch[] = [];
  const lowerText = text.toLowerCase();

  for (const term of terms) {
    const lowerTerm = term.term.toLowerCase();
    const indices: Array<[number, number]> = [];
    let startIdx = 0;
    while (true) {
      const idx = lowerText.indexOf(lowerTerm, startIdx);
      if (idx === -1) break;
      // Word boundary check (simple)
      const before = idx === 0 || /\W/.test(lowerText[idx - 1]);
      const after = idx + lowerTerm.length >= lowerText.length || /\W/.test(lowerText[idx + lowerTerm.length]);
      if (before && after) {
        indices.push([idx, idx + term.term.length]);
      }
      startIdx = idx + 1;
    }
    if (indices.length > 0) {
      matches.push({ term: term.term, definition: term.definition, indices });
    }
  }

  return matches;
}

export function detectUncertainWords(text: string, confidence?: number): string[] {
  // If confidence is low, flag potential misheard words (longer, unusual words)
  if (confidence !== undefined && confidence < 0.6) {
    const words = text.split(/\s+/);
    return words.filter(w => w.length > 7 && /[^aeiou]{4,}/i.test(w));
  }
  return [];
}
