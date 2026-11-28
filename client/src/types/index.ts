export interface User {
  id: string;
  displayName: string;
  role: 'teacher' | 'student';
  createdAt: string;
}

export interface Classroom {
  id: string;
  code: string;
  title: string;
  subject: string;
  language: string;
  status: 'active' | 'ended';
  teacherId: string;
  teacher?: User;
  createdAt: string;
  endedAt?: string;
}

export interface TranscriptSegment {
  id: string;
  classroomId: string;
  text: string;
  timestamp: string;
  confidence?: number;
  status: 'ok' | 'needs_review' | 'corrected' | 'important';
  highlightedTerms?: string[];
}

export interface Term {
  id: string;
  term: string;
  definition: string;
  subject: string;
  verified: boolean;
}

export interface Bookmark {
  id: string;
  studentId: string;
  transcriptId: string;
  transcript: TranscriptSegment;
  note?: string;
  createdAt: string;
}

export interface Correction {
  id: string;
  originalTerm: string;
  correctedTerm: string;
  teacherId: string;
  classroomId: string;
  createdAt: string;
}

export type VoiceCommand =
  | 'start'
  | 'stop'
  | 'mark'
  | 'review'
  | 'save'
  | 'unknown';

export interface AppState {
  user: User | null;
  classroom: Classroom | null;
  darkMode: boolean;
  captionSize: number; // rem units, e.g. 1.25
}
