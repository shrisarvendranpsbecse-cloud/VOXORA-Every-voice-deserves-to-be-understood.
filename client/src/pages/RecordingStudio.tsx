import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Mic, Square, Pause, Play, Save, Sparkles, ChevronLeft,
  Moon, Sun, AlertCircle, CheckCircle2, Clock, Download
} from 'lucide-react'
import { api } from '../lib/api'
import { useSession } from '../hooks/useSession'
import { SUPPORTED_SUBJECTS, SUPPORTED_LANGUAGES } from '../lib/utils'
import { VoxoraLogo } from '../components/VoxoraLogo'

interface Props { darkMode: boolean; setDarkMode: (v: boolean) => void }

export default function RecordingStudio({ darkMode, setDarkMode }: Props) {
  const { session, setSession } = useSession()
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('Biomedical Engineering')
  const [language, setLanguage] = useState('en-IN')
  const [recState, setRecState] = useState<'idle' | 'recording' | 'paused' | 'stopped'>('idle')
  const [duration, setDuration] = useState(0)
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [savedRecording, setSavedRecording] = useState<any | null>(null)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [statusMsg, setStatusMsg] = useState('')

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<number | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const animFrameRef = useRef<number | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {})
    }
  }, [])

  function drawWaveform(analyser: AnalyserNode) {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const bufferLength = analyser.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)

    const render = () => {
      animFrameRef.current = requestAnimationFrame(render)
      analyser.getByteTimeDomainData(dataArray)
      ctx.fillStyle = darkMode ? '#0f172a' : '#f8fafc'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.lineWidth = 2
      ctx.strokeStyle = '#0d9488'
      ctx.beginPath()
      const sliceWidth = canvas.width / bufferLength
      let x = 0
      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0
        const y = (v * canvas.height) / 2
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
        x += sliceWidth
      }
      ctx.lineTo(canvas.width, canvas.height / 2)
      ctx.stroke()
    }
    render()
  }

  async function startRecording() {
    setErrorMsg('')
    setStatusMsg('')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('MediaRecorder is not supported in this browser. Please use Chrome on Desktop or Android over HTTPS.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const audioCtx = new AudioContext()
      audioCtxRef.current = audioCtx
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      drawWaveform(analyser)

      const mr = new MediaRecorder(stream)
      chunksRef.current = []
      mr.ondataavailable = e => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' })
        setAudioBlob(blob)
        setAudioUrl(URL.createObjectURL(blob))
        stream.getTracks().forEach(t => t.stop())
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      }
      mr.start(500)
      mediaRecorderRef.current = mr
      setRecState('recording')
      setDuration(0)
      timerRef.current = window.setInterval(() => setDuration(d => d + 1), 1000)
    } catch (err: any) {
      setErrorMsg(
        err.name === 'NotAllowedError'
          ? 'Microphone permission denied. Please allow microphone access.'
          : err.name === 'NotFoundError'
          ? 'No microphone detected. On a laptop with a broken mic, use an Android phone over HTTPS or an external mic.'
          : `Recording error: ${err.message}`
      )
    }
  }

  function pauseRecording() {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.pause()
      if (timerRef.current) clearInterval(timerRef.current)
      setRecState('paused')
    }
  }

  function resumeRecording() {
    if (mediaRecorderRef.current?.state === 'paused') {
      mediaRecorderRef.current.resume()
      timerRef.current = window.setInterval(() => setDuration(d => d + 1), 1000)
      setRecState('recording')
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
    if (timerRef.current) clearInterval(timerRef.current)
    setRecState('stopped')
  }

  async function handleSaveRecording() {
    if (!audioBlob) return
    setSaving(true)
    setErrorMsg('')
    try {
      let userId = session.userId
      if (!userId) {
        const user = await api.createUser(session.displayName || 'VOXORA User', 'student') as any
        userId = user.id
        setSession({ userId, displayName: user.displayName, role: 'student' })
      }
      const file = new File([audioBlob], `recording_${Date.now()}.webm`, { type: audioBlob.type })
      const uploaded = await api.uploadAudio(file)
      const rec = await api.createRecording({
        title: title.trim() || `${subject} Study Recording`,
        filename: uploaded.filename,
        url: uploaded.url,
        duration,
        mimeType: audioBlob.type,
        type: 'personal',
        isPrivate: true,
        ownerId: userId,
      })
      setSavedRecording(rec)
      setStatusMsg('Recording saved privately to your Personal Library!')
    } catch (e: any) {
      setErrorMsg(e.message || 'Failed to save recording')
    } finally {
      setSaving(false)
    }
  }

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-brand-600 dark:text-brand-400 hover:opacity-80"><ChevronLeft className="w-5 h-5" /></Link>
          <VoxoraLogo className="w-8 h-8" />
        </div>
        <div className="flex items-center gap-3">
          <Link to="/library" className="text-sm font-medium text-teal-600 hover:underline">My Library</Link>
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-gray-600" />}
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-brand-700 dark:text-white flex items-center gap-2">
              <Mic className="w-5 h-5 text-teal-600" /> Voice Recording Studio
            </h1>
            <span className="font-mono text-lg font-bold text-brand-600 dark:text-teal-400 flex items-center gap-1.5">
              <Clock className="w-4 h-4" /> {formatTime(duration)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input className="input text-sm" placeholder="Recording title..." value={title} onChange={e => setTitle(e.target.value)} />
            <select className="input text-sm" value={subject} onChange={e => setSubject(e.target.value)}>
              {SUPPORTED_SUBJECTS.map(s => <option key={s}>{s}</option>)}
            </select>
            <select className="input text-sm" value={language} onChange={e => setLanguage(e.target.value)}>
              {SUPPORTED_LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
          </div>

          {/* Real Audio Waveform Canvas */}
          <canvas ref={canvasRef} width={640} height={110} className="w-full h-28 rounded-xl border border-gray-200 dark:border-gray-800 bg-slate-50 dark:bg-gray-900" />

          <div className="flex flex-wrap gap-3">
            {recState === 'idle' || recState === 'stopped' ? (
              <button onClick={startRecording} className="btn-primary">
                <Mic className="w-4 h-4" /> Start Recording
              </button>
            ) : recState === 'recording' ? (
              <>
                <button onClick={pauseRecording} className="btn-secondary">
                  <Pause className="w-4 h-4" /> Pause
                </button>
                <button onClick={stopRecording} className="btn-danger">
                  <Square className="w-4 h-4" /> Stop
                </button>
              </>
            ) : (
              <>
                <button onClick={resumeRecording} className="btn-primary">
                  <Play className="w-4 h-4" /> Resume
                </button>
                <button onClick={stopRecording} className="btn-danger">
                  <Square className="w-4 h-4" /> Stop
                </button>
              </>
            )}
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 text-red-600 bg-red-50 dark:bg-red-900/20 p-3 rounded-xl text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="flex items-center gap-2 text-green-600 bg-green-50 dark:bg-green-900/20 p-3 rounded-xl text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {statusMsg}
            </div>
          )}

          {audioUrl && (
            <div className="pt-2 space-y-3">
              <audio src={audioUrl} controls className="w-full rounded-xl" />
              <div className="flex flex-wrap gap-3">
                <button onClick={handleSaveRecording} disabled={saving || !!savedRecording} className="btn-primary text-sm">
                  <Save className="w-4 h-4" /> {saving ? 'Saving...' : savedRecording ? 'Saved' : 'Save Privately'}
                </button>
                <a href={audioUrl} download={`${title || 'voxora_recording'}.webm`} className="btn-secondary text-sm">
                  <Download className="w-4 h-4" /> Download
                </a>
                {savedRecording && (
                  <Link to="/library" className="btn-secondary text-sm">
                    <Sparkles className="w-4 h-4 text-purple-600" /> View in Personal Library
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
