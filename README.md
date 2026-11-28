# 🎓 VOXORA — AI-Powered Inclusive Learning

### Every voice deserves to be understood. 💙

VOXORA is an AI-powered classroom accessibility platform that converts spoken lectures into text, highlights important academic terminology, and helps students with hearing difficulties participate more confidently in classroom learning.

Our mission is to make education more accessible, inclusive, and understandable for everyone.

<p align="center">
  <img src="https://img.shields.io/badge/AI-Powered-7C3AED?style=flat-square" />
  <img src="https://img.shields.io/badge/Accessibility-Inclusive%20Education-0D9488?style=flat-square" />
  <img src="https://img.shields.io/badge/Platform-Web%20Application-2563EB?style=flat-square" />
  <img src="https://img.shields.io/badge/Status-Prototype-orange?style=flat-square" />
</p>

---

## 🌟 About VOXORA

In traditional classrooms, important information is often communicated through spoken explanations. Students who are deaf or hard of hearing may miss important concepts, definitions, and technical terminology.

VOXORA addresses this challenge by transforming classroom speech into readable, synchronized captions.

Instead of requiring teachers to change their teaching methods, VOXORA makes their spoken explanations more accessible through AI-assisted transcription and academic terminology recognition.

## ✨ Key Features

### 🎙️ Voice-to-Text Transcription
Convert uploaded classroom audio into readable text using speech recognition technology.

### 📝 Live Classroom Captions
Designed to make spoken classroom explanations accessible through on-screen captions.

### 🧠 Academic Terminology Recognition
Identify and highlight important subject-specific terms, especially technical vocabulary used in academic lectures.

### 📚 Interactive Definitions
Allow students to explore highlighted technical terms and understand their meanings.

### 🔖 Transcript Bookmarking
Save important explanations and sections of a transcript for later revision.

### ✏️ Transcript Corrections
Support teacher review and correction of uncertain or incorrectly recognized terminology.

### 🌍 Multilingual Learning
Designed with English and Tamil classroom environments in mind. Language recognition capabilities depend on the selected transcription engine.

### 📱 Accessible Student Experience
Provide readable captions and a student-friendly interface for accessing classroom content.

---
## 🖥️ Application Preview

Explore the different interfaces of VOXORA.

| Application Module | Description |
|---|---|
| 🏠 **Landing Page** | Introduction to VOXORA and its accessibility mission. |
| 👨‍🏫 **Teacher Dashboard** | Create classrooms and manage lecture sessions. |
| 🎓 **Student Dashboard** | Access classroom captions and learning content. |
| 🎙️ **Audio Transcription** | Upload audio and view generated transcripts with highlighted academic terminology. |

> 📸 Application screenshots will be added here as development progresses.


---

## ⚙️ How VOXORA Works

1. 👨‍🏫 The teacher creates a classroom session.
2. 🔗 Students join using a classroom code.
3. 🎙️ The teacher's speech is captured through a microphone or an audio recording is uploaded.
4. 🤖 The speech recognition engine converts audio into text.
5. 🧠 VOXORA identifies relevant academic terminology.
6. 📝 Important technical terms are highlighted in the transcript.
7. 🔖 Students can bookmark important information.
8. ✏️ Teachers can review and correct uncertain terminology.

### 🔄 System Workflow

```mermaid
flowchart TD
    A[Teacher Speech / Audio Upload] --> B[Audio Processing]
    B --> C[Speech Recognition]
    C --> D[Text Transcript]
    D --> E[Academic Terminology Detection]
    E --> F[Highlighted Transcript]
    F --> G[Student Dashboard]
    F --> H[Teacher Review and Corrections]
    H --> I[Updated Transcript]
```

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| TypeScript | Type-safe application development |
| Vite | Frontend development and build |
| Tailwind CSS | User interface styling |
| Node.js | Backend runtime |
| Express.js | Backend API |
| Socket.IO | Real-time communication |
| Prisma ORM | Database management |
| SQLite | Local database |
| Python | Audio transcription integration |
| Faster-Whisper | Optional speech recognition engine |
| Web Speech API | Browser-based live speech recognition |

---

## 📁 Project Structure

```text
VOXORA/
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── pages/
│   │   └── main.tsx
│   └── package.json
│
├── server/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── scripts/
│   │   ├── transcribe.py
│   │   └── transcribe.ps1
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   └── index.ts
│   └── package.json
│
├── assets/
│   └── screenshots/
│
├── .gitignore
├── README.md
└── docker-compose.yml
```

---

## 🚀 Getting Started

Follow these instructions to run VOXORA locally.

### 📌 Prerequisites

Install the following:

- Node.js
- npm
- Python 3.12 (recommended for Faster-Whisper)
- Git

### 1️⃣ Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

```bash
cd VOXORA
```

### 2️⃣ Install Backend Dependencies

```bash
cd server
npm install
```

Configure your environment variables using the provided `.env.example` file.

### 3️⃣ Initialize the Database

```bash
npx prisma generate
npx prisma db push
```

Run the seed command if one is configured in the project.

### 4️⃣ Start the Backend

```bash
npm run dev
```

If your project uses the Windows startup script instead, follow the commands documented in the server folder.

### 5️⃣ Install Frontend Dependencies

Open another terminal:

```bash
cd client
npm install
```

### 6️⃣ Start the Frontend

```bash
npm run dev -- --host 0.0.0.0
```

Open the local URL printed by Vite in your browser.

---

## 🐍 Optional: Configure Faster-Whisper

VOXORA supports an optional local Faster-Whisper transcription engine.

Create a Python virtual environment:

```powershell
py -3.12 -m venv .venv-whisper
```

Install the dependencies:

```powershell
.\.venv-whisper\Scripts\python.exe -m pip install --upgrade pip
.\.venv-whisper\Scripts\python.exe -m pip install faster-whisper
```

Verify the installation:

```powershell
.\.venv-whisper\Scripts\python.exe -c "import faster_whisper; print('Faster-Whisper ready')"
```

Configure the backend transcription service to use the virtual environment's Python executable.

**Note:** The Whisper model is downloaded when first required. Transcription speed depends on your hardware and selected model.

---

## 🧪 Testing

The prototype includes functionality for testing:

- Audio file uploads.
- Speech-to-text conversion.
- Transcript generation.
- Academic terminology recognition.
- Technical-term highlighting.
- Transcript storage.
- Classroom and student interactions.

Run the available project checks:

**Backend**
```bash
npx tsc --noEmit
```

**Frontend**
```bash
npx tsc --noEmit
npm run build
```

Actual microphone transcription, multilingual recognition, and cross-device synchronization should be tested in the target browser and environment before production deployment.

---

## ♿ Our Accessibility Mission

VOXORA is built around one simple belief:

**Education should never be limited by how someone hears.**

We aim to help create classrooms where spoken knowledge becomes accessible, understandable, and available to every learner.

Our goal is not to replace teachers. It is to make their teaching more accessible.

---

## 🔮 Future Enhancements

- 🌐 Improved English–Tamil code-switching support.
- 🎤 More reliable live classroom transcription.
- 📡 Improved real-time synchronization across devices.
- 📖 Expanded academic terminology databases.
- 🤖 Context-aware AI terminology correction.
- 📱 Dedicated mobile application.
- 📊 Personalized lecture notes and revision tools.
- ☁️ Cloud deployment and institutional integration.

---

## 👥 Team

**Team Audionix**

Building technology for more accessible and inclusive education.

---

## 🤝 Contributing

Contributions, suggestions, and feedback are welcome!

If you would like to improve VOXORA:

1. Fork this repository.
2. Create a feature branch.
3. Make your changes.
4. Submit a pull request.

---

## 📄 License

This project is licensed under the MIT License. See the `LICENSE` file for details.

---

<p align="center">
  <b>VOXORA</b>
  <br/>
  Every voice deserves to be understood. 💙
  <br/><br/>
  <i>Making classrooms more accessible, one voice at a time.</i>
</p>.


---

## 🛠️ Fixed Issues in Version 2

| Issue | Improvement | Status |
|---|---|---|
| Audio upload without visible transcript | Integrated `POST /api/upload/transcribe` with `faster-whisper` (`.venv-whisper`) & Windows offline `.wav` fallback, rendering timestamped segments | Verified |
| Missing terminology highlighting | Connected uploaded & live transcripts with `terminologyService.ts` and clickable definition modals | Verified |
| Weak frontend interaction | Redesigned UI with VOXORA Navy/Teal/Purple theme, SVG brand symbol, and clear pipeline states | Verified |
| Language handling limitations | Restricted UI to English (`en-IN`) and Tamil (`ta-IN`) modes with Tamil-safe guard | Verified |
| Database limitations | Backed up SQLite (`classvoice.db.v1.bak`); MySQL (`voxora_v2`) setup documented (requires local root password) | Blocked (needs local MySQL password) |
