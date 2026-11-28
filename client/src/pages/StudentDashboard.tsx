import { useState, useEffect, useRef, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BookOpen, Mic, MicOff, Moon, Sun, ChevronLeft, Bookmark,
  BookmarkCheck, AlertCircle, Clock, Star, Wifi, WifiOff,
  Search, Settings, Volume2, Users
} from 'lucide-react'
import { api } from '../lib/api'
import { getSocket } from '../lib/socket'
import { useSession } from '../hooks/useSession'
import { highlightTermsInText } from '../lib/utils'
import type { Classroom, TranscriptSegment, Term, Bookmark as BookmarkType } from '../types'

interface Props { darkMode: boolean; setDarkMode: (v: boolean) => void }

type View = 'join' | 'active' | 'bookmarks'

export default function StudentDashboard({ darkMode, setDarkMode }: Props) {
  const { session, setSession } = useSession()
  const [searchParams] = useSearchParams()
  const prefilledCode = searchParams.get('code') || ''

  const [view, setView] = useState<View>('join')
  const [displayName, setDisplayName] = useState(session.displayName || '')
  const [code, setCode] = useState(prefilledCode)
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState('')

  const [classroom, setClassroom] = useState<Classroom | null>(null)
  const [transcripts, setTranscripts] = useState<TranscriptSegment[]>([])
  const [terms, setTerms] = useState<Term[]>([])
  const [bookmarks, setBookmarks] = useState<Set<string>>(new Set())
  const [savedBookmarks, setSavedBookmarks] = useState<BookmarkType[]>([])
  const [roomStatus, setRoomStatus] = useState({ teacher: false, students: 0 })
  const [sessionStatus, setSessionStatus] = useState<'waiting' | 'started' | 'stopped'>('waiting')
  const [selectedTerm, setSelectedTerm] = useState<Term | null>(null)
  const [captionSize, setCaptionSize] = useState(session.captionSize || 1.5)
  const [searchQuery, setSearchQuery] = useState('')
  const [notification, setNotification] = useState<{ type: string; msg: string } | null>(null)

  const transcriptEndRef = useRef<HTMLDivElement>(null)
  const socket = getSocket()

  const notify = useCallback((type: string, msg: string) => {
    setNotification({ type, msg })
    setTimeout(() => setNotification(null), 4000)
  }, [])

  // Auto-scroll
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [transcripts])

  // Load bookmarks
  useEffect(() => {
    if (session.userId) {
      api.getBookmarks(session.userId).then((data: any) => {
        setSavedBookmarks(data)
        setBookmarks(new Set(data.map((b: BookmarkType) => b.transcriptId)))
      }).catch(() => {})
    }
  }, [session.userId, view])

  // Socket listeners
  useEffect(() => {
    socket.on('room:status', setRoomStatus)
    socket.on('session:status', ({ status }: { status: 'started' | 'stopped' }) => {
      setSessionStatus(status)
      notify(status === 'started' ? 'success' : 'info',
        status === 'started' ? 'Live transcription started!' : 'Session ended. Transcript saved.')
    })
    socket.on('transcript:new', (seg: TranscriptSegment) => {
      setTranscripts(prev => [...prev, seg])
    })
    socket.on('transcript:update', (payload: any) => {
      setTranscripts(prev => prev.map(t =>
        t.id === payload.transcriptId
          ? { ...t, ...(payload.text && { text: payload.text }), ...(payload.status && { status: payload.status }) }
          : t
      ))
    })
    socket.on('correction:applied', (payload: any) => {
      setTranscripts(prev => prev.map(t =>
        t.id === payload.transcriptId ? { ...t, text: payload.correctedText, status: 'corrected' } : t
      ))
      notify('info', `Transcript corrected: "${payload.originalTerm}" → "${payload.correctedTerm}"`)
    })
    socket.on('command:executed', ({ command, message }: { command: string; message: string }) => {
      notify('info', `Teacher: ${message}`)
    })
    return () => {
      socket.off('room:status')
      socket.off('session:status')
      socket.off('transcript:new')
      socket.off('transcript:update')
      socket.off('correction:applied')
      socket.off('command:executed')
    }
  }, [socket, notify])

  async function handleJoin() {
    if (!displayName.trim()) return setJoinError('Please enter your name.')
    if (!code.trim() || code.length < 4) return setJoinError('Please enter a valid classroom code.')
    setJoining(true)
    setJoinError('')
    try {
      let userId = session.userId
      if (!userId) {
        const user = await api.createUser(displayName, 'student') as any
        userId = user.id
        setSession({ userId, displayName, role: 'student' })
      }
      const cls = await api.getClassroomByCode(code.toUpperCase()) as Classroom
      if (cls.status === 'ended') {
        setJoinError('This session has ended. You can still view the saved transcript.')
      }
      setClassroom(cls)
      const termData = await api.getTerms(cls.subject) as Term[]
      setTerms(termData)
      // Load existing transcripts
      const existing = await api.getTranscripts(cls.id) as TranscriptSegment[]
      setTranscripts(existing)
      socket.emit('student:join', { classroomCode: cls.code, studentId: userId })
      setSession({ classroomId: cls.id, classroomCode: cls.code })
      setView('active')
    } catch (e: any) {
      setJoinError(e.message === 'Invalid classroom code' ? 'Invalid classroom code. Please check and try again.' : e.message)
    } finally {
      setJoining(false)
    }
  }

  async function handleBookmark(segId: string) {
    if (!session.userId) return
    if (bookmarks.has(segId)) {
      const bk = savedBookmarks.find(b => b.transcriptId === segId)
      if (bk) {
        await api.deleteBookmark(bk.id)
        setBookmarks(prev => { const n = new Set(prev); n.delete(segId); return n })
        setSavedBookmarks(prev => prev.filter(b => b.id !== bk.id))
      }
    } else {
      const bk = await api.addBookmark({ studentId: session.userId, transcriptId: segId }) as BookmarkType
      setBookmarks(prev => new Set([...prev, segId]))
      setSavedBookmarks(prev => [bk, ...prev])
      notify('success', 'Explanation bookmarked!')
    }
  }

  const filteredTranscripts = searchQuery
    ? transcripts.filter(t => t.text.toLowerCase().includes(searchQuery.toLowerCase()))
    : transcripts

  // ── JOIN VIEW ──
  if (view === 'join') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-brand-600 dark:text-brand-400">
            <ChevronLeft className="w-5 h-5" />
            <BookOpen className="w-5 h-5" />
            <span className="font-bold">ClassVoice</span>
          </Link>
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-gray-600" />}
          </button>
        </header>
        <main className="max-w-sm mx-auto px-4 py-10">
          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-brand-100 dark:bg-brand-900 rounded-2xl flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-brand-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Join Classroom</h1>
                <p className="text-sm text-gray-500">Enter the code from your teacher</p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Your Name</label>
                <input className="input" placeholder="e.g. Arjun Kumar" value={displayName}
                  onChange={e => setDisplayName(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Classroom Code</label>
                <input className="input text-2xl font-mono tracking-widest uppercase text-center" placeholder="ABC123"
                  value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={8} />
              </div>
              {joinError && (
                <div className="flex items-center gap-2 text-red-600 bg-red-50 dark:bg-red-900/20 p-3 rounded-xl text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" />{joinError}
                </div>
              )}
              <button className="btn-primary w-full justify-center py-3" onClick={handleJoin} disabled={joining}>
                {joining ? 'Joining...' : 'Join Classroom'}
              </button>
            </div>
          </div>
          <p className="text-center text-sm text-gray-400 mt-4">
            Ask your teacher for the 6-digit classroom code, or scan the QR code displayed in class.
          </p>
        </main>
      </div>
    )
  }

  // ── BOOKMARKS VIEW ──
  if (view === 'bookmarks') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
          <button onClick={() => setView('active')} className="flex items-center gap-2 text-brand-600 dark:text-brand-400">
            <ChevronLeft className="w-5 h-5" /> Back
          </button>
          <span className="font-bold text-gray-900 dark:text-white">Saved Bookmarks</span>
          <div />
        </header>
        <main className="max-w-2xl mx-auto px-4 py-6">
          {savedBookmarks.length === 0 ? (
            <div className="card text-center py-12 text-gray-400">
              <Bookmark className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p>No bookmarks yet. Tap the bookmark icon on any transcript segment.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {savedBookmarks.map(bk => (
                <div key={bk.id} className="card">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(bk.createdAt).toLocaleString()}
                    </span>
                    <button onClick={() => handleBookmark(bk.transcriptId)}
                      className="text-xs text-red-500 hover:text-red-700">Remove</button>
                  </div>
                  <p className="text-gray-900 dark:text-gray-100" style={{ fontSize: `${captionSize * 0.9}rem` }}>
                    {bk.transcript?.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    )
  }

  // ── ACTIVE VIEW ──
  return (
    <div className={`min-h-screen flex flex-col ${darkMode ? 'bg-gray-950' : 'bg-gray-50'}`}>
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 max-w-sm px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2
          ${notification.type === 'success' ? 'bg-green-600 text-white' : notification.type === 'error' ? 'bg-red-600 text-white' : 'bg-brand-600 text-white'}`}>
          {notification.msg}
        </div>
      )}

      {/* Term modal */}
      {selectedTerm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setSelectedTerm(null)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-md w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-brand-600 mb-2">{selectedTerm.term}</h3>
            <p className="text-gray-700 dark:text-gray-300">{selectedTerm.definition}</p>
            <p className="text-xs text-gray-400 mt-3">Subject: {selectedTerm.subject}</p>
            <button className="btn-primary mt-4 w-full justify-center" onClick={() => setSelectedTerm(null)}>Close</button>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-2 flex items-center justify-between">
        <div>
          <h1 className="font-bold text-gray-900 dark:text-white text-sm">{classroom?.title}</h1>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">{classroom?.subject}</span>
            <span className="text-xs text-gray-400">·</span>
            <span className={`flex items-center gap-1 text-xs ${
              sessionStatus === 'started' ? 'text-green-600' :
              sessionStatus === 'stopped' ? 'text-gray-400' : 'text-amber-500'
            }`}>
              {sessionStatus === 'started' ? <><span className="pulse-dot" /> Live</> :
               sessionStatus === 'stopped' ? '● Ended' : '◌ Waiting'}
            </span>
            <span className="text-xs text-gray-400">·</span>
            <span className="flex items-center gap-1 text-xs text-gray-400">
              <Users className="w-3 h-3" /> {roomStatus.students}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setView('bookmarks')} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 relative">
            <Bookmark className="w-4 h-4 text-gray-600 dark:text-gray-400" />
            {bookmarks.size > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-brand-600 rounded-full text-white text-[10px] flex items-center justify-center">
                {bookmarks.size}
              </span>
            )}
          </button>
          <button onClick={() => setDarkMode(!darkMode)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-gray-600" />}
          </button>
        </div>
      </header>

      {/* Controls bar */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-2 flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9 py-1.5 text-sm" placeholder="Search transcript..."
            value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Settings className="w-3.5 h-3.5" />
          <input type="range" min={1} max={2.5} step={0.1} value={captionSize}
            onChange={e => { const v = parseFloat(e.target.value); setCaptionSize(v); setSession({ captionSize: v }) }}
            className="w-20 accent-brand-600" />
          <span className="text-xs text-gray-400">{captionSize.toFixed(1)}x</span>
        </div>
      </div>

      {/* Transcript */}
      <main className="flex-1 overflow-y-auto p-4 max-w-3xl mx-auto w-full"
        style={{ '--caption-size': `${captionSize}rem` } as React.CSSProperties}>
        {sessionStatus === 'waiting' && transcripts.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <Volume2 className="w-10 h-10 mx-auto mb-3 opacity-50 animate-pulse" />
            <p className="text-lg font-medium">Waiting for teacher to start...</p>
            <p className="text-sm mt-2">Captions will appear here automatically when the teacher begins speaking.</p>
          </div>
        )}
        {filteredTranscripts.length === 0 && searchQuery && (
          <div className="text-center py-8 text-gray-400">
            <p>No results for "{searchQuery}"</p>
          </div>
        )}
        <div className="space-y-3 caption-container">
          {filteredTranscripts.map(seg => {
            const parts = highlightTermsInText(seg.text, terms)
            const isBookmarked = bookmarks.has(seg.id)
            return (
              <div key={seg.id} className={`p-4 rounded-2xl border-l-4 ${
                seg.status === 'important' ? 'bg-green-50 dark:bg-green-900/20 border-green-400' :
                seg.status === 'needs_review' ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-400' :
                seg.status === 'corrected' ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-400' :
                'bg-white dark:bg-gray-900 border-transparent shadow-sm'
              }`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <Clock className="w-3 h-3" />
                    {new Date(seg.timestamp).toLocaleTimeString()}
                    {seg.status === 'important' && (
                      <span className="badge bg-green-100 text-green-700"><Star className="w-3 h-3" /> Important</span>
                    )}
                    {seg.status === 'needs_review' && (
                      <span className="badge bg-amber-100 text-amber-700">⚠ Under Review</span>
                    )}
                    {seg.status === 'corrected' && (
                      <span className="badge bg-blue-100 text-blue-700">✓ Corrected</span>
                    )}
                  </div>
                  <button onClick={() => handleBookmark(seg.id)} aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark this'}>
                    {isBookmarked
                      ? <BookmarkCheck className="w-5 h-5 text-brand-600" />
                      : <Bookmark className="w-5 h-5 text-gray-300 hover:text-brand-400 transition-colors" />
                    }
                  </button>
                </div>
                <p className="caption-text text-gray-900 dark:text-gray-100 leading-relaxed">
                  {parts.map((part, i) =>
                    part.isTerm && part.term ? (
                      <span key={i} className="term-highlight" onClick={() => setSelectedTerm(part.term!)}>
                        {part.text}
                      </span>
                    ) : <span key={i}>{part.text}</span>
                  )}
                </p>
              </div>
            )
          })}
          <div ref={transcriptEndRef} />
        </div>
      </main>
    </div>
  )
}
