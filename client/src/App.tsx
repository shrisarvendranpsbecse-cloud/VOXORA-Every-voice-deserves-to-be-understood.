import { Routes, Route } from 'react-router-dom'
import { useEffect, useState } from 'react'
import LandingPage from './pages/LandingPage'
import TeacherDashboard from './pages/TeacherDashboard'
import StudentDashboard from './pages/StudentDashboard'
import AudioTestPage from './pages/AudioTestPage'
import RecordingStudio from './pages/RecordingStudio'
import LibraryPage from './pages/LibraryPage'
import SocialPage from './pages/SocialPage'
import NotFound from './pages/NotFound'

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    try { return localStorage.getItem('classvoice_dark') === 'true' } catch { return false }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    localStorage.setItem('classvoice_dark', String(darkMode))
  }, [darkMode])

  return (
    <div className={darkMode ? 'dark' : ''}>
      <Routes>
        <Route path="/" element={<LandingPage darkMode={darkMode} setDarkMode={setDarkMode} />} />
        <Route path="/teacher" element={<TeacherDashboard darkMode={darkMode} setDarkMode={setDarkMode} />} />
        <Route path="/student" element={<StudentDashboard darkMode={darkMode} setDarkMode={setDarkMode} />} />
        <Route path="/test" element={<AudioTestPage darkMode={darkMode} setDarkMode={setDarkMode} />} />
        <Route path="/studio" element={<RecordingStudio darkMode={darkMode} setDarkMode={setDarkMode} />} />
        <Route path="/library" element={<LibraryPage darkMode={darkMode} setDarkMode={setDarkMode} />} />
        <Route path="/social" element={<SocialPage darkMode={darkMode} setDarkMode={setDarkMode} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  )
}
