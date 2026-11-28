const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(BASE + url, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

export const api = {
  // Users
  createUser: (displayName: string, role: 'teacher' | 'student') =>
    request('/users', { method: 'POST', body: JSON.stringify({ displayName, role }) }),
  getUser: (id: string) => request(`/users/${id}`),

  // Classrooms
  createClassroom: (data: { title: string; subject: string; language: string; teacherId: string }) =>
    request('/classrooms', { method: 'POST', body: JSON.stringify(data) }),
  getClassroomByCode: (code: string) => request(`/classrooms/code/${code}`),
  getClassroomById: (id: string) => request(`/classrooms/${id}`),
  endClassroom: (id: string) => request(`/classrooms/${id}/end`, { method: 'PATCH' }),
  getTeacherClassrooms: (teacherId: string) => request(`/classrooms/teacher/${teacherId}`),

  // Transcripts
  addTranscript: (data: { classroomId: string; text: string; confidence?: number; subject?: string }) =>
    request('/transcripts', { method: 'POST', body: JSON.stringify(data) }),
  getTranscripts: (classroomId: string) => request(`/transcripts/classroom/${classroomId}`),
  updateTranscript: (id: string, data: { text?: string; status?: string }) =>
    request(`/transcripts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  markImportant: (id: string) =>
    request(`/transcripts/${id}/important`, { method: 'PATCH' }),

  // Bookmarks
  addBookmark: (data: { studentId: string; transcriptId: string; note?: string }) =>
    request('/bookmarks', { method: 'POST', body: JSON.stringify(data) }),
  getBookmarks: (studentId: string) => request(`/bookmarks/student/${studentId}`),
  deleteBookmark: (id: string) => request(`/bookmarks/${id}`, { method: 'DELETE' }),

  // Terms
  getTerms: (subject?: string) => request(`/terms${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`),
  addTerm: (data: { term: string; definition: string; subject: string }) =>
    request('/terms', { method: 'POST', body: JSON.stringify(data) }),
  matchTerms: (text: string, subject: string) =>
    request('/terms/match', { method: 'POST', body: JSON.stringify({ text, subject }) }),

  // Corrections
  addCorrection: (data: { originalTerm: string; correctedTerm: string; teacherId: string; classroomId: string }) =>
    request('/corrections', { method: 'POST', body: JSON.stringify(data) }),

  // Upload & Transcribe
  uploadAudio: async (file: File) => {
    const formData = new FormData();
    formData.append('audio', file);
    const res = await fetch(BASE + '/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    return data;
  },
  transcribeAudio: (filename: string, subject: string, language: string) =>
    request('/upload/transcribe', {
      method: 'POST',
      body: JSON.stringify({ filename, subject, language }),
    }),
};
