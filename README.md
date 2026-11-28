# 🎙️ VOXORA — AI-Powered Inclusive Learning

> **"Every voice deserves to be understood."**

VOXORA (built on ClassVoice) is an AI-powered, voice-first classroom accessibility platform designed for hearing-impaired and hard-of-hearing students in Indian colleges. It converts a teacher's natural speech into real-time synchronized captions, highlights subject-specific technical terminology, supports voice commands, and enables server-side audio transcription.

Built for **Wispr Flow — Build for Bharat (Inclusive Education)**.

---

## ✨ Features

| Feature | Status | Notes |
|---|---|---|
| 🎙️ Live microphone transcription (Web Speech API) | ✅ Working | Chrome on Android/Desktop recommended |
| 📱 Android phone as wireless microphone | ✅ Working | Teacher opens `/teacher` on phone |
| 🔄 Real-time classroom sync (Socket.IO) | ✅ Working | Multi-student room broadcast |
| 🔬 Subject-aware terminology highlighting | ✅ Working | 29+ seeded terms (Biomedical, CS, Physics, Math, Chemistry) |
| 🗣️ Teacher voice commands | ✅ Working | `"ClassVoice, start/stop/mark..."` |
| 👩‍🏫 Teacher correction workflow | ✅ Working | Updates student screens & SQLite |
| 🔖 Student bookmarking | ✅ Working | Saved per student in SQLite |
| 📂 Server-side audio upload & transcription | ✅ Working | `faster-whisper` (CPU) + Windows offline `.wav` fallback |
| 🌙 Dark mode & adjustable caption size | ✅ Working | Accessibility controls |
| 🔗 QR code classroom joining | ✅ Working | Instant join link |
| 🐳 Docker Compose deployment | ✅ Configured | `docker compose up --build` |

---

## 🏗️ Architecture

```mermaid
flowchart LR
  T["Teacher Device (Phone / Laptop)"] -->|Web Speech API / Audio| C["React + Vite Frontend"]
  S["Student Devices"] -->|Socket.IO + REST| C
  C -->|REST /api/* & Socket.IO| B["Node.js + Express + Socket.IO Backend"]
  B -->|Prisma ORM| D[("SQLite Database")]
  B -->|faster-whisper / Windows Speech| W["Offline Audio Transcription"]
```

---

## 🚀 Quick Start (Windows & Local Development)

### Prerequisites
- **Node.js 18+** and **npm**
- *(Optional, for MP3/Tamil server-side transcription)* **Python 3.10+** with `pip install faster-whisper`

### 1. Backend Setup

```powershell
# In PowerShell (if script execution is restricted):
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process -Force

cd server
npm install
npx prisma db push
npm run build
node start-server.js
```

### 2. Frontend Setup

```powershell
cd client
npm install
npm run dev
```

### 3. Docker Compose (Alternative)

```bash
docker compose up --build
```

---

## 🔌 API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/users` | Create teacher/student user |
| `POST` | `/api/classrooms` | Create classroom & generate code |
| `GET` | `/api/classrooms/code/:code` | Join classroom by code |
| `POST` | `/api/transcripts` | Save transcript segment & match terms |
| `PATCH` | `/api/transcripts/:id` | Correct transcript segment |
| `POST` | `/api/bookmarks` | Save student bookmark |
| `GET` | `/api/terms?subject=...` | Fetch subject terminology |
| `POST` | `/api/upload` | Upload WAV/MP3 audio file |
| `POST` | `/api/upload/transcribe` | Transcribe uploaded audio & highlight terms |

---

## ⚠️ Known Limitations

1. **Web Speech API Browser Support:** Live microphone transcription requires Chrome/Chromium. Firefox and Safari are not supported.
2. **Tamil & Code-Switching:** Browser Web Speech API does not guarantee accurate simultaneous English-Tamil code-switching.
3. **Server-Side MP3/Tamil Transcription:** Requires `faster-whisper` (`pip install faster-whisper`). Without it, Windows falls back to built-in offline `System.Speech.Recognition` for `.wav` files (`en-US`).

---

## 📄 License

MIT License — see [LICENSE](LICENSE).
