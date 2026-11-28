import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'classvoice_session';

interface SessionData {
  userId?: string;
  displayName?: string;
  role?: 'teacher' | 'student';
  darkMode?: boolean;
  captionSize?: number;
  classroomId?: string;
  classroomCode?: string;
}

export function useSession() {
  const [session, setSessionState] = useState<SessionData>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  const setSession = useCallback((updates: Partial<SessionData>) => {
    setSessionState(prev => {
      const next = { ...prev, ...updates };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setSessionState({});
  }, []);

  return { session, setSession, clearSession };
}
