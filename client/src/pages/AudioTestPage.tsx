import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  Upload, Mic, AlertCircle, CheckCircle2,
  ChevronLeft, FileAudio, Moon, Sun, Info, Volume2, Loader2, Clock, BookOpen, Download
} from 'lucide-react'
import { api } from '../lib/api'
import { highlightTermsInText, SUPPORTED_SUBJECTS, SUPPORTED_LANGUAGES, downloadTextFile, segmentsToVtt } from '../lib/utils'
import type { Term } from '../types'

interface Props { darkMode: boolean; setDarkMode: (v: boolean) => void }

type PipelineState =
  | 'idle'
  | 'selected'
  | 'uploading'
  | 'uploaded'
  | 'transcribing'
  | 'completed'
  | 'failed'

interface TranscribedSegmentItem {
  id: string
  text: string
  start: number
  end: number
  confidence?: number
  status: string
  highlightedTerms?: string[]
}

export default function AudioTestPage({ darkMode, setDarkMode }: Props) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [pipelineState, setPipelineState] = useState<PipelineState>('idle')
  const [uploadResult, setUploadResult] = useState<any | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [subject, setSubject] = useState('Biomedical Engineering')
  const [language, setLanguage] = useState('en-IN')
  const [terms, setTerms] = useState<Term[]>([])
  const [selectedTerm, setSelectedTerm] = useState<Term | null>(null)

  const [transcriptionResult, setTranscriptionResult] = useState<{
    engine: string
    language: string
    fullText: string
    segments: TranscribedSegmentItem[]
    highlightedTerms: string[]
    message?: string
  } | null>(null)

  const audioRef = useRef<HTMLAudioElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setSelectedFile(file)
    setUploadResult(null)
    setTranscriptionResult(null)
    setErrorMsg('')
    setPipelineState('selected')
  }

  async function handleUploadAndTranscribe() {
    if (!selectedFile) return
    setErrorMsg('')
    setTranscriptionResult(null)
    setPipelineState('uploading')

    let uploaded: any
    try {
      uploaded = await api.uploadAudio(selectedFile)
      setUploadResult(uploaded)
      setPipelineState('uploaded')
    } catch (e: any) {
      setErrorMsg(e.message || 'Audio upload failed.')
      setPipelineState('failed')
      return
    }

    // Start transcription immediately
    setPipelineState('transcribing')
    try {
      const [termData, txData] = await Promise.all([
        api.getTerms(subject) as Promise<Term[]>,
        api.transcribeAudio(uploaded.filename, subject, language) as Promise<any>,
      ])
      setTerms(termData)
      setTranscriptionResult(txData)
      setPipelineState('completed')
    } catch (e: any) {
      setErrorMsg(e.message || 'Transcription failed.')
      setPipelineState('failed')
    }
  }

  const matchedTermObjects = transcriptionResult
    ? terms.filter(t =>
        transcriptionResult.highlightedTerms.some(ht => ht.toLowerCase() === t.term.toLowerCase())
      )
    : []

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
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

      <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-brand-600 dark:text-brand-400">
          <ChevronLeft className="w-5 h-5" />
          <Mic className="w-5 h-5" />
          <span className="font-bold">ClassVoice · Audio Upload &amp; Transcription</span>
        </Link>
        <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
          {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-gray-600" />}
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div className="card bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800">
          <div className="flex gap-3">
            <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-blue-900 dark:text-blue-300">Server-Side Audio Transcription</h3>
              <p className="text-sm text-blue-800 dark:text-blue-400 mt-1">
                Upload a <strong>WAV</strong> or <strong>MP3</strong> lecture recording. ClassVoice transcribes it on the server
                (using <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">faster-whisper</code> if installed, or Windows offline
                Speech Recognition for <code className="bg-blue-100 dark:bg-blue-900 px-1 rounded">.wav</code> files), saves the transcript
                to SQLite, and highlights subject terminology automatically.
              </p>
            </div>
          </div>
        </div>

        {/* Upload & Settings Card */}
        <div className="card space-y-4">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Upload className="w-5 h-5 text-brand-600" /> Upload &amp; Transcribe Audio
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Subject</label>
              <select className="input text-sm" value={subject} onChange={e => setSubject(e.target.value)}>
                {SUPPORTED_SUBJECTS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Language</label>
              <select className="input text-sm" value={language} onChange={e => setLanguage(e.target.value)}>
                {SUPPORTED_LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </div>
          </div>

          <div
            className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl p-8 text-center cursor-pointer hover:border-brand-400 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <FileAudio className="w-10 h-10 mx-auto mb-3 text-gray-400" />
            <p className="text-gray-600 dark:text-gray-400 mb-1">
              {selectedFile ? selectedFile.name : 'Click to select audio file'}
            </p>
            <p className="text-xs text-gray-400">WAV, MP3, OGG, WebM · Max 100 MB</p>
            <input ref={fileInputRef} type="file" accept="audio/*,.mp3,.wav,.ogg,.webm,.m4a" className="hidden"
              onChange={handleFileSelect} />
          </div>

          {selectedFile && (
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedFile.name}</p>
                <p className="text-xs text-gray-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <button
                onClick={handleUploadAndTranscribe}
                className="btn-primary text-sm py-2 px-4"
                disabled={pipelineState === 'uploading' || pipelineState === 'transcribing'}
              >
                {pipelineState === 'uploading' && <><Loader2 className="w-4 h-4 animate-spin" /> Uploading...</>}
                {pipelineState === 'transcribing' && <><Loader2 className="w-4 h-4 animate-spin" /> Transcribing...</>}
                {pipelineState !== 'uploading' && pipelineState !== 'transcribing' && 'Upload & Transcribe'}
              </button>
            </div>
          )}

          {/* Status Banner */}
          {pipelineState === 'uploading' && (
            <div className="flex items-center gap-2 text-brand-600 bg-brand-50 dark:bg-brand-900/20 p-3 rounded-xl text-sm">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" /> Uploading audio file to server...
            </div>
          )}
          {pipelineState === 'uploaded' && (
            <div className="flex items-center gap-2 text-green-600 bg-green-50 dark:bg-green-900/20 p-3 rounded-xl text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> Audio uploaded. Starting transcription...
            </div>
          )}
          {pipelineState === 'transcribing' && (
            <div className="flex items-center gap-2 text-brand-600 bg-brand-50 dark:bg-brand-900/20 p-3 rounded-xl text-sm">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" /> Transcribing speech and identifying {subject} terminology...
            </div>
          )}
          {pipelineState === 'failed' && errorMsg && (
            <div className="flex items-start gap-2 text-red-600 bg-red-50 dark:bg-red-900/20 p-3 rounded-xl text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Transcription Failed</p>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
            </div>
          )}

          {uploadResult && (
            <div className="pt-2">
              <audio ref={audioRef} src={uploadResult.url} className="w-full rounded-xl" controls />
            </div>
          )}
        </div>

        {/* Transcript Output Card */}
        {pipelineState === 'completed' && transcriptionResult && (
          <div className="card space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-brand-600" /> Transcript
              </h2>
              <span className="badge bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">
                Engine: {transcriptionResult.engine}
              </span>
            </div>

            {transcriptionResult.segments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {uploadResult?.url && (
                  <a href={uploadResult.url} download={uploadResult.originalName || 'lecture_audio.wav'} className="btn-secondary text-xs py-1.5 px-3">
                    <Download className="w-3.5 h-3.5" /> Download Audio
                  </a>
                )}
                <button
                  onClick={() => {
                    const txt = transcriptionResult.segments.map(s => `[${s.start.toFixed(1)}s - ${s.end.toFixed(1)}s] ${s.text}`).join('\n')
                    downloadTextFile('voxora_transcript.txt', txt)
                  }}
                  className="btn-secondary text-xs py-1.5 px-3"
                >
                  <Download className="w-3.5 h-3.5" /> Download (.TXT)
                </button>
                <button
                  onClick={() => downloadTextFile('voxora_transcript.vtt', segmentsToVtt(transcriptionResult.segments), 'text/vtt;charset=utf-8')}
                  className="btn-secondary text-xs py-1.5 px-3"
                >
                  <Download className="w-3.5 h-3.5" /> Download (.VTT)
                </button>
              </div>
            )}

            {transcriptionResult.segments.length === 0 ? (
              <div className="p-4 bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 rounded-xl text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {transcriptionResult.message || 'No speech was detected in the uploaded audio.'}
              </div>
            ) : (
              <>
                {/* Highlighted Terms Summary */}
                {matchedTermObjects.length > 0 && (
                  <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl border border-yellow-200 dark:border-yellow-800">
                    <p className="text-xs font-semibold text-yellow-900 dark:text-yellow-300 mb-2 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" /> Highlighted {subject} Terms (click for definition):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {matchedTermObjects.map(t => (
                        <button
                          key={t.id}
                          onClick={() => setSelectedTerm(t)}
                          className="badge bg-yellow-100 text-yellow-900 hover:bg-yellow-200 cursor-pointer border border-yellow-300"
                        >
                          {t.term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Timestamped Segments */}
                <div className="space-y-3">
                  {transcriptionResult.segments.map(seg => {
                    const parts = highlightTermsInText(seg.text, terms)
                    return (
                      <div key={seg.id} className={`p-3 rounded-xl border-l-4 ${
                        seg.status === 'needs_review'
                          ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-400'
                          : 'bg-gray-50 dark:bg-gray-800/60 border-brand-400'
                      }`}>
                        <div className="flex items-center gap-2 text-xs text-gray-400 mb-1">
                          <Clock className="w-3 h-3" />
                          <span>{seg.start.toFixed(1)}s – {seg.end.toFixed(1)}s</span>
                          {seg.status === 'needs_review' && (
                            <span className="badge bg-amber-100 text-amber-700">⚠ Needs Review</span>
                          )}
                        </div>
                        <p className="text-gray-900 dark:text-gray-100 leading-relaxed">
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
                </div>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
