import { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  Mic, MicOff, Square, Play, ChevronLeft, Moon, Sun,
  AlertCircle, CheckCircle2, Copy, Users, BookOpen, Settings,
  Volume2, Clock, Star, Wifi, WifiOff, Edit3, History
} from 'lucide-react'
import { api } from '../lib/api'
import { getSocket } from '../lib/socket'
import { useSpeech } from '../hooks/useSpeech'
import { useSession } from '../hooks/useSession'
import { highlightTermsInText, SUPPORTED_SUBJECTS, SUPPORTED_LANGUAGES } from '../lib/utils'
import type { Classroom, TranscriptSegment, Term } from '../types'

interface Props { darkMode: boolean; setDarkMode: (v: boolean) => void }

type View = 'setup' | 'active' | 'history'

export default function TeacherDashboard({ darkMode, setDarkMode }: Props) {
  const { session, setSession } = useSession()

  // Setup state
  const [view, setView] = useState<View>('setup')
  const [displayName, setDisplayName] = useState(session.displayName || '')
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('Biomedical Engineering')
  const [language, setLanguage] = useState('en-IN')
  const [creating, setCreating] = useState(false)
  const [setupError, setSetupError] = useState('')

  // Active session
  const [classroom, setClassroom] = useState<Classroom | null>(null)
  const [transcripts, setTranscripts] = useState<TranscriptSegment[]>([])
  const [interimText, setInterimText] = useState('')
  const [terms, setTerms] = useState<Term[]>([])
  const [roomStatus, setRoomStatus] = useState({ teacher: false, students: 0 })
  const [notification, setNotification] = useState<{ type: 'info' | 'success' | 'warning' | 'error'; msg: string } | null>(null)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [selectedTerm, setSelectedTerm] = useState<Term | null>(null)
  const [copied, setCopied] = useState(false)
  const [showQR, setShowQR] = useState(false)
  const [captionSize, setCaptionSize] = useState(session.captionSize || 1.25)
  const [pastClassrooms, setPastClassrooms] = useState<Classroom[]>([])

  // Correction modal
  const [correctionModal, setCorrectionModal] = useState<{ segId: string; original: string } | null>(null)
  const [correctionInput, setCorrectionInput] = useState('')

  const transcriptEndRef = useRef<HTMLDivElement>(null)
  const socket = getSocket()

  const notify = useCallback((type: 'info' | 'success' | 'warning' | 'error', msg: string) => {
    setNotification({ type, msg })
    setTimeout(() => setNotification(null), 4000)
  }, [])

  const [pendingCommand, setPendingCommand] = useState<string | null>(null)

  // Speech hook
  const { status: speechStatus, start: startSpeech, stop: stopSpeech } = useSpeech({
    language,
    onTranscript: useCallback(async (text: string, isFinal: boolean, confidence?: number) => {
      if (!isFinal) {
        setInterimText(text)
        return
      }
      setInterimText('')
      if (!classroom) return
      try {
        const seg = await api.addTranscript({
          classroomId: classroom.id,
          text,
          confidence,
          subject: classroom.subject,
        }) as TranscriptSegment
        setTranscripts(prev => [...prev, seg])
        socket.emit('transcript:new', {
          classroomCode: classroom.code,
          segment: seg,
        })
      } catch (e: any) {
        notify('error', `Failed to save transcript: ${e.message}`)
      }
    }, [classroom, socket, notify]),
    onCommand: useCallback((command: string) => {
      setPendingCommand(command)
    }, []),
    onError: useCallback((msg: string) => {
      notify('error', msg)
      setIsTranscribing(false)
    }, [notify]),
  })

  // Handle voice commands cleanly after useSpeech is initialized
  useEffect(() => {
    if (!pendingCommand || !classroom) return
    const command = pendingCommand
    setPendingCommand(null)

    let msg = ''
    switch (command) {
      case 'start':
        if (!isTranscribing) { startSpeech(); setIsTranscribing(true) }
        msg = 'Live transcription started.'
        break
      case 'stop':
        stopSpeech(); setIsTranscribing(false)
        msg = 'Transcription stopped.'
        break
      case 'mark':
        msg = 'Current explanation marked as important.'
        if (transcripts.length > 0) {
          const last = transcripts[transcripts.length - 1]
          api.markImportant(last.id).then(() => {
            setTranscripts(prev => prev.map(t => t.id === last.id ? { ...t, status: 'important' } : t))
            socket.emit('transcript:update', { classroomCode: classroom.code, transcriptId: last.id, status: 'important' })
          })
        }
        break
      default:
        msg = `Command: ${command}`
    }
    notify('success', msg)
    socket.emit('command:executed', { classroomCode: classroom.code, command, message: msg })
  }, [pendingCommand, classroom, isTranscribing, transcripts, socket, notify, startSpeech, stopSpeech])

  // Auto-scroll
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [transcripts, interimText])

  // Load terms when subject changes
  useEffect(() => {
    if (subject) {
      api.getTerms(subject).then((data: any) => setTerms(data)).catch(() => {})
    }
  }, [subject])

  // Load past classrooms
  useEffect(() => {
    if (session.userId) {
      api.getTeacherClassrooms(session.userId).then((data: any) => setPastClassrooms(data)).catch(() => {})
    }
  }, [session.userId, view])

  // Socket listeners
  useEffect(() => {
    socket.on('room:status', setRoomStatus)
    return () => { socket.off('room:status') }
  }, [socket])

  async function handleCreateClassroom() {
    if (!displayName.trim()) return setSetupError('Please enter your name.')
    if (!title.trim()) return setSetupError('Please enter a lecture title.')
    setCreating(true)
    setSetupError('')
    try {
      let userId = session.userId
      if (userId) {
        try {
          await api.getUser(userId)
        } catch {
          userId = undefined
        }
      }
      if (!userId) {
        const user = await api.createUser(displayName, 'teacher') as any
        userId = user.id
        setSession({ userId, displayName, role: 'teacher' })
      }
      const cls = await api.createClassroom({ title, subject, language, teacherId: userId! }) as Classroom
      setClassroom(cls)
      setSession({ classroomId: cls.id, classroomCode: cls.code })
      const terms = await api.getTerms(cls.subject) as Term[]
      setTerms(terms)
      socket.emit('teacher:join', { classroomCode: cls.code })
      setView('active')
      notify('success', 'Classroom created! Students can join with the code.')
    } catch (e: any) {
      setSetupError(e.message)
    } finally {
      setCreating(false)
    }
  }

  function handleStartTranscription() {
    setIsTranscribing(true)
    startSpeech()
    socket.emit('session:status', { classroomCode: classroom?.code, status: 'started' })
    notify('info', 'Live transcription started. Your students can now follow the lecture.')
  }

  function handleStopTranscription() {
    setIsTranscribing(false)
    stopSpeech()
    socket.emit('session:status', { classroomCode: classroom?.code, status: 'stopped' })
    notify('info', 'Transcription stopped. Session data saved.')
  }

  async function handleEndSession() {
    handleStopTranscription()
    if (classroom) {
      await api.endClassroom(classroom.id)
    }
    setClassroom(null)
    setTranscripts([])
    setView('setup')
  }

  function copyCode() {
    if (classroom) {
      navigator.clipboard.writeText(classroom.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  async function handleCorrect(segId: string, correctedText: string) {
    if (!classroom || !session.userId) return
    const seg = transcripts.find(t => t.id === segId)
    if (!seg) return
    // Update transcript text
    await api.updateTranscript(segId, { text: correctedText, status: 'corrected' })
    await api.addCorrection({ originalTerm: seg.text, correctedTerm: correctedText, teacherId: session.userId, classroomId: classroom.id })
    setTranscripts(prev => prev.map(t => t.id === segId ? { ...t, text: correctedText, status: 'corrected' } : t))
    socket.emit('correction:applied', {
      classroomCode: classroom.code,
      transcriptId: segId,
      originalTerm: seg.text,
      correctedTerm: correctedText,
      correctedText,
    })
    notify('success', 'Correction applied to all student screens.')
    setCorrectionModal(null)
  }

  const studentJoinUrl = classroom
    ? `${window.location.origin}/student?code=${classroom.code}`
    : ''

  // ── SETUP VIEW ──
  if (view === 'setup') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-brand-600 dark:text-brand-400 hover:opacity-80">
            <ChevronLeft className="w-5 h-5" />
            <Mic className="w-5 h-5" />
            <span className="font-bold">ClassVoice</span>
          </Link>
          <div className="flex items-center gap-2">
            {session.userId && (
              <button onClick={() => setView('history')} className="btn-secondary text-sm py-1.5 px-3">
                <History className="w-4 h-4" /> History
              </button>
            )}
            <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
              {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-gray-600" />}
            </button>
          </div>
        </header>
        <main className="max-w-lg mx-auto px-4 py-10">
          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-brand-100 dark:bg-brand-900 rounded-2xl flex items-center justify-center">
                <Mic className="w-6 h-6 text-brand-600 dark:text-brand-400" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Teacher Dashboard</h1>
                <p className="text-sm text-gray-500">Create a new classroom session</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Your Name</label>
                <input className="input" placeholder="e.g. Dr. Priya Krishnan" value={displayName}
                  onChange={e => setDisplayName(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Lecture Title</label>
                <input className="input" placeholder="e.g. Introduction to ECG Signals" value={title}
                  onChange={e => setTitle(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject</label>
                <select className="input" value={subject} onChange={e => setSubject(e.target.value)}>
                  {SUPPORTED_SUBJECTS.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Recognition Language</label>
                <select className="input" value={language} onChange={e => setLanguage(e.target.value)}>
                  {SUPPORTED_LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
                </select>
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                  ⚠️ Tamil and English-Tamil code-switching accuracy depends on browser and device. Chrome on Android provides best results.
                </p>
              </div>
              {setupError && (
                <div className="flex items-center gap-2 text-red-600 bg-red-50 dark:bg-red-900/30 p-3 rounded-xl text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {setupError}
                </div>
              )}
              <button className="btn-primary w-full justify-center py-3" onClick={handleCreateClassroom} disabled={creating}>
                {creating ? 'Creating...' : 'Create Classroom'}
              </button>
            </div>
          </div>

          <div className="card mt-4 bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800">
            <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2 flex items-center gap-2">
              <Smartphone className="w-4 h-4" /> Using Your Phone as Microphone
            </h3>
            <p className="text-sm text-blue-800 dark:text-blue-300">
              Open ClassVoice on your Android phone browser and use it as the teacher device — the phone's microphone
              captures audio while students view captions on laptops or other phones.
            </p>
          </div>
        </main>
      </div>
    )
  }

  // ── HISTORY VIEW ──
  if (view === 'history') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
          <button onClick={() => setView('setup')} className="flex items-center gap-2 text-brand-600 dark:text-brand-400">
            <ChevronLeft className="w-5 h-5" /> Back
          </button>
          <span className="font-bold text-gray-900 dark:text-white">Lecture History</span>
          <div />
        </header>
        <main className="max-w-2xl mx-auto px-4 py-8">
          {pastClassrooms.length === 0 ? (
            <div className="card text-center text-gray-400 py-12">
              <History className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p>No past classrooms yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pastClassrooms.map(cls => (
                <div key={cls.id} className="card">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{cls.title}</h3>
                      <p className="text-sm text-gray-500">{cls.subject} · Code: <span className="font-mono font-bold">{cls.code}</span></p>
                      <p className="text-xs text-gray-400 mt-1">{new Date(cls.createdAt).toLocaleString()}</p>
                    </div>
                    <span className={`badge ${cls.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      {cls.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    )
  }

  // ── ACTIVE SESSION VIEW ──
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 max-w-sm px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 transition-all
          ${notification.type === 'success' ? 'bg-green-600 text-white' :
            notification.type === 'error' ? 'bg-red-600 text-white' :
            notification.type === 'warning' ? 'bg-amber-500 text-white' : 'bg-brand-600 text-white'}`}>
          {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {notification.msg}
        </div>
      )}

      {/* Term definition modal */}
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

      {/* Correction modal */}
      {correctionModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="font-bold text-gray-900 dark:text-white mb-2">Correct Transcript</h3>
            <p className="text-xs text-gray-500 mb-3">Original: "{correctionModal.original}"</p>
            <textarea className="input h-24 resize-none" value={correctionInput}
              onChange={e => setCorrectionInput(e.target.value)}
              defaultValue={correctionModal.original}
            />
            <div className="flex gap-3 mt-4">
              <button className="btn-primary flex-1 justify-center" onClick={() => handleCorrect(correctionModal.segId, correctionInput)}>
                Apply Correction
              </button>
              <button className="btn-secondary flex-1 justify-center" onClick={() => setCorrectionModal(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* QR Modal */}
      {showQR && classroom && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowQR(false)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 text-center shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-gray-900 dark:text-white mb-4">Students: Scan to Join</h3>
            <div className="bg-white p-4 rounded-xl inline-block">
              <QRCodeSVG value={studentJoinUrl} size={200} />
            </div>
            <p className="text-sm text-gray-500 mt-3 font-mono font-bold">{classroom.code}</p>
            <button className="btn-secondary mt-4 w-full justify-center" onClick={() => setShowQR(false)}>Close</button>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center">
            <Mic className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-bold text-gray-900 dark:text-white text-sm">{classroom?.title}</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500">{classroom?.subject}</span>
              <span className="text-xs text-gray-400">·</span>
              <span className={`flex items-center gap-1 text-xs ${roomStatus.students > 0 ? 'text-green-600' : 'text-gray-400'}`}>
                <Users className="w-3 h-3" /> {roomStatus.students} student{roomStatus.students !== 1 ? 's' : ''}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-lg px-2 py-1">
            <span className="text-xs font-mono font-bold text-gray-900 dark:text-white">{classroom?.code}</span>
            <button onClick={copyCode} className="p-1 hover:text-brand-600">
              {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
            </button>
          </div>
          <button onClick={() => setShowQR(true)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-xs text-gray-600 dark:text-gray-400 font-medium">
            QR
          </button>
          <button onClick={() => setDarkMode(!darkMode)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-gray-600" />}
          </button>
        </div>
      </header>

      {/* Main */}
      <div className="flex-1 flex flex-col lg:flex-row max-w-7xl mx-auto w-full gap-0 lg:gap-4 p-4">
        {/* Transcript Panel */}
        <div className="flex-1 flex flex-col">
          {/* Controls */}
          <div className="card mb-3 flex items-center gap-3 flex-wrap">
            {!isTranscribing ? (
              <button onClick={handleStartTranscription} className="btn-primary">
                <Play className="w-4 h-4" /> Start Transcription
              </button>
            ) : (
              <button onClick={handleStopTranscription} className="btn-danger">
                <Square className="w-4 h-4" /> Stop
              </button>
            )}
            <div className={`flex items-center gap-1.5 text-sm ${
              speechStatus === 'active' ? 'text-green-600' :
              speechStatus === 'error' ? 'text-red-600' :
              speechStatus === 'unsupported' ? 'text-amber-600' : 'text-gray-500'
            }`}>
              {speechStatus === 'active' ? <><span className="pulse-dot" /> Live</> :
               speechStatus === 'requesting' ? <><Wifi className="w-4 h-4 animate-spin" /> Requesting...</> :
               speechStatus === 'unsupported' ? <><WifiOff className="w-4 h-4" /> Browser unsupported</> :
               speechStatus === 'error' ? <><MicOff className="w-4 h-4" /> Mic error</> :
               <><MicOff className="w-4 h-4" /> Idle</>}
            </div>
            {isTranscribing && transcripts.length > 0 && (
              <button onClick={async () => {
                const last = transcripts[transcripts.length - 1]
                await api.markImportant(last.id)
                setTranscripts(prev => prev.map(t => t.id === last.id ? { ...t, status: 'important' } : t))
                socket.emit('transcript:update', { classroomCode: classroom?.code, transcriptId: last.id, status: 'important' })
                notify('success', 'Marked as important!')
              }} className="btn-secondary text-sm py-1.5 px-3">
                <Star className="w-4 h-4" /> Mark Important
              </button>
            )}
            <button onClick={handleEndSession} className="ml-auto text-sm text-red-600 hover:text-red-700 dark:text-red-400 font-medium">
              End Session
            </button>
          </div>

          {/* Speech unsupported warning */}
          {speechStatus === 'unsupported' && (
            <div className="card mb-3 bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-amber-900 dark:text-amber-300">Web Speech API not supported</p>
                  <p className="text-sm text-amber-800 dark:text-amber-400 mt-1">
                    Your browser does not support live microphone transcription. Please use <strong>Google Chrome</strong> on Android or desktop.
                    You can still use the <Link to="/test" className="underline">Audio Upload page</Link> to test with recorded files.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Transcript */}
          <div className="card flex-1 overflow-y-auto max-h-[60vh] lg:max-h-[calc(100vh-280px)]"
            style={{ '--caption-size': `${captionSize}rem` } as React.CSSProperties}>
            {transcripts.length === 0 && !interimText ? (
              <div className="text-center text-gray-400 dark:text-gray-600 py-16">
                <Volume2 className="w-10 h-10 mx-auto mb-3 opacity-50" />
                <p className="text-sm">No transcript yet. Start transcription to begin.</p>
                <p className="text-xs mt-2 text-gray-400">
                  Voice command: <span className="font-mono bg-gray-100 dark:bg-gray-800 px-1 rounded">"ClassVoice, start transcription"</span>
                </p>
              </div>
            ) : (
              <div className="space-y-3 caption-container">
                {transcripts.map(seg => {
                  const parts = highlightTermsInText(seg.text, terms)
                  return (
                    <div key={seg.id} className={`p-3 rounded-xl border-l-4 ${
                      seg.status === 'important' ? 'bg-green-50 dark:bg-green-900/20 border-green-400' :
                      seg.status === 'needs_review' ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-400' :
                      seg.status === 'corrected' ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-400' :
                      'bg-gray-50 dark:bg-gray-800/50 border-transparent'
                    }`}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2 text-xs text-gray-400">
                          <Clock className="w-3 h-3" />
                          {new Date(seg.timestamp).toLocaleTimeString()}
                          {seg.status === 'important' && <span className="badge bg-green-100 text-green-700">★ Important</span>}
                          {seg.status === 'needs_review' && <span className="badge bg-amber-100 text-amber-700">⚠ Review</span>}
                          {seg.status === 'corrected' && <span className="badge bg-blue-100 text-blue-700">✓ Corrected</span>}
                        </div>
                        <button onClick={() => { setCorrectionModal({ segId: seg.id, original: seg.text }); setCorrectionInput(seg.text) }}
                          className="text-xs text-gray-400 hover:text-brand-600 flex items-center gap-1">
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                      </div>
                      <p className="caption-text text-gray-900 dark:text-gray-100 leading-relaxed">
                        {parts.map((part, i) =>
                          part.isTerm && part.term ? (
                            <span key={i} className="term-highlight" onClick={() => setSelectedTerm(part.term!)}>
                              {part.text}
                            </span>
                          ) : (
                            <span key={i}>{part.text}</span>
                          )
                        )}
                      </p>
                    </div>
                  )
                })}
                {interimText && (
                  <div className="p-3 rounded-xl border-l-4 border-brand-300 bg-brand-50 dark:bg-brand-900/20 opacity-70">
                    <p className="caption-text text-gray-600 dark:text-gray-400 italic">{interimText}...</p>
                  </div>
                )}
                <div ref={transcriptEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="lg:w-72 space-y-3 mt-3 lg:mt-0">
          {/* Caption size */}
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
              <Settings className="w-4 h-4" /> Caption Size
            </h3>
            <input type="range" min={0.9} max={2.5} step={0.1} value={captionSize}
              onChange={e => { const v = parseFloat(e.target.value); setCaptionSize(v); setSession({ captionSize: v }) }}
              className="w-full accent-brand-600" />
            <p className="text-xs text-gray-400 mt-1 text-center">{captionSize.toFixed(1)}rem</p>
          </div>

          {/* Terms list */}
          <div className="card">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4" /> {subject} Terms
              <span className="badge bg-brand-100 text-brand-700 ml-auto">{terms.length}</span>
            </h3>
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {terms.slice(0, 20).map(term => (
                <button key={term.id} onClick={() => setSelectedTerm(term)}
                  className="w-full text-left text-xs px-2 py-1.5 rounded-lg hover:bg-brand-50 dark:hover:bg-brand-900/30 text-gray-700 dark:text-gray-300 transition-colors">
                  {term.term}
                </button>
              ))}
            </div>
          </div>

          {/* Voice commands */}
          <div className="card bg-gray-50 dark:bg-gray-800">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Voice Commands</h3>
            {[
              '"ClassVoice, start transcription"',
              '"ClassVoice, stop transcription"',
              '"ClassVoice, mark this definition"',
            ].map(cmd => (
              <p key={cmd} className="text-xs text-gray-600 dark:text-gray-400 font-mono bg-white dark:bg-gray-900 rounded px-2 py-1 mb-1">
                {cmd}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// Missing import
function Smartphone(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="5" y="2" width="14" height="20" rx="2" ry="2"/>
      <line x1="12" y1="18" x2="12.01" y2="18"/>
    </svg>
  )
}
