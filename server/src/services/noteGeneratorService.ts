import { findTermsInText } from './terminologyService';

export interface GeneratedNote {
  title: string;
  subject: string;
  overview: string;
  concepts: string[];
  definitions: Array<{ term: string; definition: string }>;
  terminology: string[];
  summary: string;
  generatorMode: string;
}

/**
 * Generates structured lecture notes from a transcript using extractive
 * sentence selection and the subject-aware terminology database.
 * Does not fabricate facts not present in the transcript.
 */
export async function generateStructuredNotes(
  transcriptText: string,
  title: string,
  subject: string
): Promise<GeneratedNote> {
  const cleaned = transcriptText.trim();
  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 10);

  const matchedTerms = await findTermsInText(cleaned, subject);
  const terminology = matchedTerms.map(m => m.term);
  const definitions = matchedTerms.map(m => ({
    term: m.term,
    definition: m.definition,
  }));

  const overview = sentences.length > 0
    ? sentences.slice(0, 2).join(' ')
    : 'Transcript is too short to generate an overview.';

  // Extract key concept sentences (sentences containing matched terms or key cue words)
  const cueRegex = /\b(is|are|refers to|means|called|defined as|records|measures|detects|important|remember)\b/i;
  const conceptSentences = sentences.filter(
    s =>
      terminology.some(t => s.toLowerCase().includes(t.toLowerCase())) ||
      cueRegex.test(s)
  );
  const concepts = (conceptSentences.length > 0 ? conceptSentences : sentences).slice(0, 6);

  const summaryParts: string[] = [];
  if (terminology.length > 0) {
    summaryParts.push(`Key terms covered: ${terminology.join(', ')}.`);
  }
  if (sentences.length > 2) {
    summaryParts.push(sentences[sentences.length - 1]);
  }
  const summary = summaryParts.join(' ') || overview;

  return {
    title: title || `${subject} Lecture Notes`,
    subject,
    overview,
    concepts,
    definitions,
    terminology,
    summary,
    generatorMode: 'Extractive + Terminology Engine (offline, no paid LLM)',
  };
}
