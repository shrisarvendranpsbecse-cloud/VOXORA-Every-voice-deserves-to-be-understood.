import { Link } from 'react-router-dom'
import {
  Mic, Users, BookOpen, Zap, Globe, Shield, ArrowRight,
  CheckCircle, Smartphone, Upload, Moon, Sun, Wifi, Volume2
} from 'lucide-react'
import { VoxoraLogo } from '../components/VoxoraLogo'

interface Props {
  darkMode: boolean
  setDarkMode: (v: boolean) => void
}

export default function LandingPage({ darkMode, setDarkMode }: Props) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-slate-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/85 dark:bg-gray-900/85 backdrop-blur border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" aria-label="VOXORA Home">
            <VoxoraLogo />
          </Link>
          <nav className="flex items-center gap-3">
            <Link to="/teacher" className="hidden sm:inline-block text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-brand-600">
              Teacher
            </Link>
            <Link to="/student" className="hidden sm:inline-block text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-teal-600">
              Student
            </Link>
            <Link to="/studio" className="hidden sm:inline-block text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-teal-600">
              Studio
            </Link>
            <Link to="/library" className="hidden sm:inline-block text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-purple-600">
              Library
            </Link>
            <Link to="/social" className="hidden sm:inline-block text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-brand-600">
              Groups
            </Link>
            <Link to="/test" className="text-sm text-teal-600 dark:text-teal-400 hover:underline font-medium">
              Audio Test
            </Link>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-gray-600" />}
            </button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 pt-14 pb-12 text-center">
        <div className="inline-flex items-center gap-2 bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-200 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
          <Zap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          VOXORA · AI-Powered Inclusive Learning
        </div>
        <h1 className="text-4xl md:text-6xl font-extrabold text-brand-700 dark:text-white mb-4 leading-tight tracking-tight">
          Every voice deserves<br />
          <span className="bg-gradient-to-r from-teal-600 to-purple-600 bg-clip-text text-transparent">
            to be understood.
          </span>
        </h1>
        <p className="text-lg md:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto mb-10">
          VOXORA converts a teacher&apos;s natural speech into real-time synchronized captions for hearing-impaired
          students — with subject-aware terminology highlighting, English &amp; Tamil modes, and offline audio transcription.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/teacher" className="btn-primary text-lg px-8 py-3.5 active:scale-[0.98] transition-transform">
            <Mic className="w-5 h-5" />
            Create Classroom
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/student" className="btn-secondary text-lg px-8 py-3.5 border-teal-200 hover:border-teal-400 active:scale-[0.98] transition-transform">
            <BookOpen className="w-5 h-5 text-teal-600" />
            Start Learning
          </Link>
          <a href="/voxora-extension.zip" download="voxora-extension.zip" className="btn-secondary text-lg px-6 py-3.5 border-purple-200 hover:border-purple-400 active:scale-[0.98] transition-transform">
            <Upload className="w-5 h-5 text-purple-600 rotate-180" />
            Download Extension
          </a>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-center text-brand-700 dark:text-white mb-10">How VOXORA Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { icon: Mic, step: '1', title: 'Teacher Speaks', desc: 'Teacher speaks naturally via phone mic, headset, or uploaded lecture audio.' },
            { icon: Zap, step: '2', title: 'AI Processes', desc: 'Speech is transcribed and subject-specific technical terms are highlighted.' },
            { icon: Wifi, step: '3', title: 'Instant Sync', desc: 'Captions broadcast to all connected student devices over Socket.IO.' },
            { icon: BookOpen, step: '4', title: 'Students Follow', desc: 'Students read large captions, tap terms for definitions, and bookmark notes.' },
          ].map(({ icon: Icon, step, title, desc }) => (
            <div key={step} className="card text-center relative hover:shadow-md transition-shadow">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-teal-600 rounded-full flex items-center justify-center text-white text-sm font-bold">{step}</div>
              <div className="mt-4 mb-3 flex justify-center">
                <div className="w-14 h-14 bg-brand-50 dark:bg-brand-900 rounded-2xl flex items-center justify-center">
                  <Icon className="w-7 h-7 text-brand-600 dark:text-brand-300" />
                </div>
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Language Support Section */}
      <section className="max-w-4xl mx-auto px-4 py-10">
        <div className="card border-brand-100 dark:border-gray-800">
          <h2 className="text-xl font-bold text-brand-700 dark:text-white mb-4 flex items-center gap-2">
            <Globe className="w-5 h-5 text-teal-600" /> Language Support (English &amp; Tamil)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500">
                  <th className="py-2 pr-4">Language</th>
                  <th className="py-2 pr-4">Transcription Approach</th>
                  <th className="py-2">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                <tr>
                  <td className="py-3 pr-4 font-semibold text-gray-900 dark:text-white">English</td>
                  <td className="py-3 pr-4 text-gray-600 dark:text-gray-300">
                    Windows Speech Recognition / Faster-Whisper for uploaded audio; browser Web Speech API for live mic
                  </td>
                  <td className="py-3"><span className="badge bg-green-100 text-green-700">Currently tested</span></td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-gray-900 dark:text-white">Tamil</td>
                  <td className="py-3 pr-4 text-gray-600 dark:text-gray-300">
                    Faster-Whisper (<code className="text-xs">ta</code>) for uploaded audio; browser <code className="text-xs">ta-IN</code> for live mic where supported
                  </td>
                  <td className="py-3"><span className="badge bg-amber-100 text-amber-700">Needs verification</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-white dark:bg-gray-900 py-14">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-center text-brand-700 dark:text-white mb-10">Key Accessibility Features</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Smartphone, title: 'Phone as Microphone', desc: 'Use an Android phone browser as a wireless microphone.' },
              { icon: Upload, title: 'Audio Upload & Transcribe', desc: 'Upload WAV/MP3 files for offline transcription and term highlighting.' },
              { icon: Globe, title: 'English & Tamil Modes', desc: 'Separate English and Tamil recognition modes without silent misrouting.' },
              { icon: BookOpen, title: 'Smart Terminology', desc: 'Subject-aware AI highlights Biomedical, CS, Physics, Math, and Chemistry terms.' },
              { icon: Users, title: 'Multi-student Sync', desc: 'All students see captions simultaneously; teacher corrections sync live.' },
              { icon: Shield, title: 'Persistent Storage', desc: 'Transcripts, bookmarks, and corrections are saved in the database.' },
              { icon: Volume2, title: 'Voice Commands', desc: '"ClassVoice, start transcription / mark this definition / stop."' },
              { icon: CheckCircle, title: 'Correction Workflow', desc: 'Uncertain words flagged for teacher review and instant correction.' },
              { icon: Zap, title: 'High-contrast Mode', desc: 'Large captions, adjustable font sizes, and dark mode.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-4 p-4 rounded-xl hover:bg-brand-50 dark:hover:bg-gray-800 transition-colors">
                <div className="w-10 h-10 bg-teal-50 dark:bg-teal-900/30 rounded-xl flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white text-sm mb-1">{title}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-brand-800 text-gray-300 py-8 text-center text-sm">
        <div className="flex justify-center items-center gap-2 mb-2">
          <VoxoraLogo showText={false} className="w-7 h-7" />
          <span className="text-white font-bold">VOXORA</span>
        </div>
        <p>Every voice deserves to be understood. · Build for Bharat — Inclusive Education</p>
        <p className="mt-1 text-xs text-gray-400">Open source · MIT License</p>
      </footer>
    </div>
  )
}
