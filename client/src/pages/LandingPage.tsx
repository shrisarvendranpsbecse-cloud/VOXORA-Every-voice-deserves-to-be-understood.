import { Link } from 'react-router-dom'
import {
  Mic, Users, BookOpen, Zap, Globe, Shield, ArrowRight,
  CheckCircle, Smartphone, Upload, Moon, Sun, Wifi, Volume2
} from 'lucide-react'

interface Props {
  darkMode: boolean
  setDarkMode: (v: boolean) => void
}

export default function LandingPage({ darkMode, setDarkMode }: Props) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-50 via-white to-blue-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-brand-600 rounded-xl flex items-center justify-center">
              <Mic className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-brand-700 dark:text-brand-400 text-lg">ClassVoice</span>
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-none">Build for Bharat</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-gray-600" />}
            </button>
            <Link to="/test" className="text-sm text-brand-600 dark:text-brand-400 hover:underline font-medium">
              Audio Test
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 pt-16 pb-12 text-center">
        <div className="inline-flex items-center gap-2 bg-brand-100 dark:bg-brand-900 text-brand-700 dark:text-brand-300 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
          <Zap className="w-4 h-4" />
          Wispr Flow — Build for Bharat · Inclusive Education
        </div>
        <h1 className="text-4xl md:text-6xl font-extrabold text-gray-900 dark:text-white mb-4 leading-tight">
          Every Word Matters.<br />
          <span className="text-brand-600">Every Student Included.</span>
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto mb-10">
          ClassVoice converts teacher speech into real-time captions for hearing-impaired students in Indian colleges —
          AI-powered terminology highlighting, multilingual support, and instant synchronization.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/teacher" className="btn-primary text-lg px-8 py-3.5">
            <Mic className="w-5 h-5" />
            I'm a Teacher
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/student" className="btn-secondary text-lg px-8 py-3.5">
            <BookOpen className="w-5 h-5" />
            I'm a Student
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-10">How ClassVoice Works</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { icon: Mic, step: '1', title: 'Teacher Speaks', desc: 'Teacher talks naturally — via phone mic, headset, or external microphone.' },
            { icon: Zap, step: '2', title: 'AI Processes', desc: 'Speech recognized in real time. Technical terms identified and highlighted automatically.' },
            { icon: Wifi, step: '3', title: 'Instant Sync', desc: 'Captions broadcast to all student devices over the classroom session instantly.' },
            { icon: BookOpen, step: '4', title: 'Students Follow', desc: 'Students read large captions, tap terms for definitions, and bookmark key explanations.' },
          ].map(({ icon: Icon, step, title, desc }) => (
            <div key={step} className="card text-center relative">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-brand-600 rounded-full flex items-center justify-center text-white text-sm font-bold">{step}</div>
              <div className="mt-4 mb-3 flex justify-center">
                <div className="w-14 h-14 bg-brand-50 dark:bg-brand-900 rounded-2xl flex items-center justify-center">
                  <Icon className="w-7 h-7 text-brand-600 dark:text-brand-400" />
                </div>
              </div>
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-white dark:bg-gray-900 py-14">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-10">Key Features</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Smartphone, title: 'Phone as Microphone', desc: 'Teacher uses Android phone as a wireless microphone — no hardware required.' },
              { icon: Upload, title: 'Audio Upload Mode', desc: 'Upload MP3/WAV files for transcription testing — perfect for demos.' },
              { icon: Globe, title: 'English & Tamil', desc: 'Supports Indian English and Tamil speech recognition via Web Speech API.' },
              { icon: BookOpen, title: 'Smart Terminology', desc: 'Subject-aware AI highlights Biomedical, CS, Physics, and more technical terms automatically.' },
              { icon: Users, title: 'Multi-student Sync', desc: 'All students see captions simultaneously. Corrections update every screen instantly.' },
              { icon: Shield, title: 'Offline-ready DB', desc: 'SQLite database keeps transcripts, bookmarks, and corrections even after session ends.' },
              { icon: Volume2, title: 'Voice Commands', desc: '"ClassVoice, start transcription." Hands-free teacher control.' },
              { icon: CheckCircle, title: 'Correction Workflow', desc: 'Uncertain words flagged. Teacher corrects — all student screens and saved transcripts update.' },
              { icon: Zap, title: 'High-contrast Mode', desc: 'Large captions, adjustable font sizes, and dark mode for maximum readability.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-4 p-4 rounded-xl hover:bg-brand-50 dark:hover:bg-gray-800 transition-colors">
                <div className="w-10 h-10 bg-brand-100 dark:bg-brand-900 rounded-xl flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-brand-600 dark:text-brand-400" />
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

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 py-16 text-center">
        <div className="card bg-gradient-to-r from-brand-600 to-brand-700 text-white border-0">
          <h2 className="text-3xl font-bold mb-4">Ready to make your classroom inclusive?</h2>
          <p className="text-brand-100 mb-8 max-w-xl mx-auto">
            Start a session in seconds. No hardware required. No paid APIs. Works on any modern browser.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/teacher" className="bg-white text-brand-700 hover:bg-brand-50 font-semibold px-8 py-3 rounded-xl transition-colors inline-flex items-center gap-2">
              <Mic className="w-5 h-5" /> Start as Teacher
            </Link>
            <Link to="/student" className="bg-brand-500 hover:bg-brand-400 text-white font-semibold px-8 py-3 rounded-xl transition-colors inline-flex items-center gap-2">
              <BookOpen className="w-5 h-5" /> Join as Student
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-8 text-center text-sm">
        <div className="flex justify-center items-center gap-2 mb-2">
          <div className="w-6 h-6 bg-brand-600 rounded-lg flex items-center justify-center">
            <Mic className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-white font-semibold">ClassVoice</span>
        </div>
        <p>Built for Wispr Flow · Build for Bharat · Inclusive Education Track</p>
        <p className="mt-1 text-xs">Open source · No paid APIs required · MIT License</p>
      </footer>
    </div>
  )
}
