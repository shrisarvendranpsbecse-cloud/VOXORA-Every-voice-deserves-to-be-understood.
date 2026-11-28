import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Users, UserPlus, Check, X, Bell, ChevronLeft, Moon, Sun, Plus
} from 'lucide-react'
import { api } from '../lib/api'
import { useSession } from '../hooks/useSession'
import { VoxoraLogo } from '../components/VoxoraLogo'

interface Props { darkMode: boolean; setDarkMode: (v: boolean) => void }

export default function SocialPage({ darkMode, setDarkMode }: Props) {
  const { session } = useSession()
  const [searchQ, setSearchQ] = useState('')
  const [users, setUsers] = useState<any[]>([])
  const [friends, setFriends] = useState<any[]>([])
  const [groups, setGroups] = useState<any[]>([])
  const [groupName, setGroupName] = useState('')
  const [notifications, setNotifications] = useState<any[]>([])

  async function refresh() {
    if (!session.userId) return
    api.getFriends(session.userId).then((d: any) => setFriends(d)).catch(() => {})
    api.getUserGroups(session.userId).then((d: any) => setGroups(d.groups || [])).catch(() => {})
    api.getNotifications(session.userId).then((d: any) => setNotifications(d)).catch(() => {})
  }

  useEffect(() => { refresh() }, [session.userId])

  async function handleSearch() {
    const res = await api.searchUsers(searchQ) as any[]
    setUsers(res.filter(u => u.id !== session.userId))
  }

  async function handleCreateGroup() {
    if (!session.userId || !groupName.trim()) return
    await api.createGroup(groupName.trim(), session.userId)
    setGroupName('')
    refresh()
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <header className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-brand-600 dark:text-brand-400"><ChevronLeft className="w-5 h-5" /></Link>
          <VoxoraLogo className="w-8 h-8" />
        </div>
        <div className="flex items-center gap-3">
          <Link to="/library" className="text-sm font-medium text-teal-600 hover:underline">My Library</Link>
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
            {darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-gray-600" />}
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Find Classmates & Friends */}
        <div className="card space-y-4">
          <h2 className="text-lg font-bold text-brand-700 dark:text-white flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-teal-600" /> Friends &amp; Classmates
          </h2>
          <div className="flex gap-2">
            <input className="input text-sm" placeholder="Search classmates..." value={searchQ} onChange={e => setSearchQ(e.target.value)} />
            <button onClick={handleSearch} className="btn-primary text-sm">Search</button>
          </div>
          {users.map(u => (
            <div key={u.id} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-800 rounded-xl text-sm">
              <span>{u.displayName} <span className="text-xs text-gray-400">({u.role})</span></span>
              {session.userId && (
                <button onClick={() => api.sendFriendRequest(session.userId!, u.id).then(refresh)} className="btn-secondary text-xs py-1 px-2.5">
                  Add Friend
                </button>
              )}
            </div>
          ))}
          <div className="border-t border-gray-100 dark:border-gray-800 pt-3 space-y-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase">Connections ({friends.length})</h3>
            {friends.map(f => (
              <div key={f.id} className="flex items-center justify-between text-sm p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <span className="font-mono text-xs">{f.status}</span>
                {f.status === 'pending' && f.receiverId === session.userId && (
                  <div className="flex gap-1">
                    <button onClick={() => api.respondFriendRequest(f.id, 'accepted').then(refresh)} className="p-1 text-green-600"><Check className="w-4 h-4" /></button>
                    <button onClick={() => api.respondFriendRequest(f.id, 'rejected').then(refresh)} className="p-1 text-red-600"><X className="w-4 h-4" /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Study Groups & Notifications */}
        <div className="space-y-6">
          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-brand-700 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-purple-600" /> Study Groups
            </h2>
            <div className="flex gap-2">
              <input className="input text-sm" placeholder="New study group name..." value={groupName} onChange={e => setGroupName(e.target.value)} />
              <button onClick={handleCreateGroup} className="btn-primary text-sm"><Plus className="w-4 h-4" /> Create</button>
            </div>
            {groups.map(g => (
              <div key={g.id} className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-sm font-medium text-gray-900 dark:text-white">
                {g.name}
              </div>
            ))}
          </div>

          <div className="card space-y-3">
            <h2 className="text-sm font-bold text-brand-700 dark:text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-teal-600" /> Notifications ({notifications.length})
            </h2>
            {notifications.map(n => (
              <p key={n.id} className="text-xs text-gray-600 dark:text-gray-300 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">{n.message}</p>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
