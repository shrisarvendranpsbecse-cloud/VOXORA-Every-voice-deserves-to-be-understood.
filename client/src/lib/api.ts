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

  // Recordings (V2)
  createRecording: (data: any) => request('/recordings', { method: 'POST', body: JSON.stringify(data) }),
  getUserRecordings: (userId: string) => request(`/recordings/user/${userId}`),
  getClassroomRecordings: (classroomId: string) => request(`/recordings/classroom/${classroomId}`),
  updateRecording: (id: string, data: any) => request(`/recordings/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteRecording: (id: string, ownerId: string) => request(`/recordings/${id}?ownerId=${encodeURIComponent(ownerId)}`, { method: 'DELETE' }),

  // AI Lecture Notes (V2)
  generateNotes: (data: { transcriptText: string; title?: string; subject: string; ownerId: string; classroomId?: string; recordingId?: string; isPrivate?: boolean }) =>
    request('/notes/generate', { method: 'POST', body: JSON.stringify(data) }),
  getUserNotes: (userId: string) => request(`/notes/user/${userId}`),
  getClassroomNotes: (classroomId: string, role: 'teacher' | 'student' = 'student') =>
    request(`/notes/classroom/${classroomId}?role=${role}`),
  updateNote: (id: string, data: any) => request(`/notes/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  publishNote: (id: string, ownerId: string) => request(`/notes/${id}/publish`, { method: 'PATCH', body: JSON.stringify({ ownerId }) }),
  deleteNote: (id: string, ownerId: string) => request(`/notes/${id}?ownerId=${encodeURIComponent(ownerId)}`, { method: 'DELETE' }),

  // Social: Friends, Study Groups, Sharing, Notifications (V2)
  searchUsers: (q: string) => request(`/social/users/search?q=${encodeURIComponent(q)}`),
  sendFriendRequest: (senderId: string, receiverId: string) => request('/social/friends/request', { method: 'POST', body: JSON.stringify({ senderId, receiverId }) }),
  respondFriendRequest: (id: string, status: 'accepted' | 'rejected') => request(`/social/friends/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  getFriends: (userId: string) => request(`/social/friends/${userId}`),
  removeFriend: (id: string) => request(`/social/friends/${id}`, { method: 'DELETE' }),
  createGroup: (name: string, creatorId: string) => request('/social/groups', { method: 'POST', body: JSON.stringify({ name, creatorId }) }),
  getUserGroups: (userId: string) => request(`/social/groups/user/${userId}`),
  inviteToGroup: (groupId: string, userId: string) => request(`/social/groups/${groupId}/invite`, { method: 'POST', body: JSON.stringify({ userId }) }),
  respondGroupInvite: (memberId: string, status: 'accepted' | 'rejected') => request(`/social/groups/member/${memberId}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  shareResource: (data: { resourceType: 'note' | 'recording'; resourceId: string; ownerId: string; targetUserId?: string; targetGroupId?: string }) =>
    request('/social/share', { method: 'POST', body: JSON.stringify(data) }),
  getSharedWithMe: (userId: string) => request(`/social/shared/${userId}`),
  getNotifications: (userId: string) => request(`/social/notifications/${userId}`),
};
