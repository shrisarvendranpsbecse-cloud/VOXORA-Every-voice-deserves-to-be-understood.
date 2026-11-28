import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen, Mic, FileText, Bookmark, Share2, Trash2, Lock,
  ChevronLeft, Moon, Sun, Search, Sparkles, Download
} from 'lucide-react'
import { api } from '../lib/api'
import { useSession } from '../hooks/useSession'
import { VoxoraLogo } from '../components/VoxoraLogo'

interface Props { darkMode: boolean; setDarkMode: (v: boolean) => void }

export default function LibraryPage({ darkMode, setDarkMode }: Props) {
  const { session } = useSession()
  const [tab, setTab] = useState<'recordings' | 'notes' | 'bookmarks' | 'shared'>('recordings')
  const [recordings, setRecordings] = useState<any[]>([])
  const [notes, setNotes] = useState<any[]>([])
  const [bookmarks, setBookmarks] = useState<any[]>([])
  const [shared, setShared] = useState<any[]>([])
  const [query, setQuery] = useState('')
  const [noteInput, setNoteInput] = useState('')
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    if (!session.userId) return
    api.getUserRecordings(session.userId).then((d: any) => setRecordings(d)).catch(() => {})
    api.getUserNotes(session.userId).then((d: any) => setNotes(d)).catch(() => {})
    api.getBookmarks(session.userId).then((d: any) => setBookmarks(d)).catch(() => {})
    api.getSharedWithMe(session.userId).then((d: any) => setShared(d)).catch(() => {})
  }, [session.userId])

  async function handleGenerateQuickNote() {
    if (!session.userId || !noteInput.trim()) return
    setGenerating(true)
    try {
      const created = await api.generateNotes({
        transcriptText: noteInput,
        title: 'Study Note',
        subject: 'Biomedical Engineering',
        ownerId: session.userId,
        isPrivate: true,
      })
      setNotes(prev => [created, ...prev])
      setNoteInput('')
      setTab('notes')
    } finally {
      setGenerating(false)
    }
  }

  async function handleDeleteRecording(id: string) {
    if (!session.userId) return
    await api.deleteRecording(id, session.userId)
    setRecordings(prev => prev.filter(r => r.id !== id))
  }

  async function handleDeleteNote(id: string) {
    if (!session.userId) return
    await api.deleteNote(id, session.userId)
    setNotes(prev => prev.filter(n => n.id !== id))
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-brand-600 dark:text-brand-400"><ChevronLeft className="w-5 h-5" /></Link>
          <VoxoraLogo className="w-8 h-8" />
        </div>
        <div className="flex items-center gap-3">
          <Link to="/studio" className="text-sm font-medium text-teal-600 hover:underline">Recording Studio</Link>
          <Link to="/social" className="text-sm font-medium text-purple-600 hover:underline">Friends &amp; Groups</Link>
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-gray-600" />}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-brand-700 dark:text-white">Personal Learning Library</h1>
            <p className="text-sm text-gray-500">Private by default. Only you control what is shared.</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-9 py-2 text-sm" placeholder="Search library..." value={query} onChange={e => setQuery(e.target.value)} />
          </div>
        </div>

        {/* AI Note Generator Box */}
        {session.userId && (
          <div className="card space-y-3 border-purple-100 dark:border-gray-800">
            <h2 className="text-sm font-bold text-brand-700 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-600" /> Generate AI Lecture Notes from Transcript
            </h2>
            <textarea
              className="input text-sm h-20 resize-none"
              placeholder="Paste a lecture transcript here to generate structured study notes..."
              value={noteInput}
              onChange={e => setNoteInput(e.target.value)}
            />
            <button onClick={handleGenerateQuickNote} disabled={generating || !noteInput.trim()} className="btn-primary text-sm">
              <Sparkles className="w-4 h-4" /> {generating ? 'Generating...' : 'Generate AI Notes'}
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 flex-wrap">
          {[
            { id: 'recordings', label: `My Recordings (${recordings.length})`, icon: Mic },
            { id: 'notes', label: `My AI Notes (${notes.length})`, icon: FileText },
            { id: 'bookmarks', label: `Bookmarks (${bookmarks.length})`, icon: Bookmark },
            { id: 'shared', label: `Shared With Me (${shared.length})`, icon: Share2 },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id as any)}
              className={`px-4 py-2 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-colors ${
                tab === id ? 'bg-brand-600 text-white' : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-800'
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>

        {!session.userId ? (
          <div className="card text-center py-12 text-gray-500">
            <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p>Join a classroom or create a recording in the <Link to="/studio" className="text-teal-600 underline">Recording Studio</Link> to initialize your personal library.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {tab === 'recordings' && recordings.filter(r => r.title.toLowerCase().includes(query.toLowerCase())).map(rec => (
              <div key={rec.id} className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-gray-900 dark:text-white">{rec.title}</h3>
                    {rec.isPrivate && <span className="badge bg-gray-100 text-gray-600"><Lock className="w-3 h-3" /> Private</span>}
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{rec.duration}s · {new Date(rec.createdAt).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <audio src={rec.url} controls className="h-9" />
                  <a href={rec.url} download={rec.filename} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" title="Download">
                    <Download className="w-4 h-4 text-gray-600" />
                  </a>
                  <button onClick={() => handleDeleteRecording(rec.id)} className="p-2 rounded-lg hover:bg-red-50 text-red-500" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {tab === 'notes' && notes.filter(n => n.title.toLowerCase().includes(query.toLowerCase())).map(note => (
              <div key={note.id} className="card space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-brand-700 dark:text-white">{note.title}</h3>
                    <span className="badge bg-teal-100 text-teal-700">{note.subject}</span>
                    <span className="badge bg-purple-100 text-purple-700">{note.status}</span>
                  </div>
                  <button onClick={() => handleDeleteNote(note.id)} className="text-red-500 hover:text-red-700">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300"><strong>Overview:</strong> {note.overview}</p>
                <p className="text-sm text-gray-600 dark:text-gray-400"><strong>Summary:</strong> {note.summary}</p>
              </div>
            ))}

            {tab === 'bookmarks' && bookmarks.map(bk => (
              <div key={bk.id} className="card">
                <p className="text-xs text-gray-400 mb-1">{new Date(bk.createdAt).toLocaleString()}</p>
                <p className="text-gray-900 dark:text-gray-100">{bk.transcript?.text}</p>
              </div>
            ))}

            {tab === 'shared' && shared.map(s => (
              <div key={s.id} className="card">
                <p className="text-sm font-medium text-gray-900 dark:text-white">Shared {s.resourceType}: {s.resourceId}</p>
                <p className="text-xs text-gray-400">{new Date(s.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
