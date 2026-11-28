# VOXORA – 3-Minute Competition Demo Script

## 0:00–0:25 — Problem & Target Students
> "In Indian engineering colleges, lakhs of hearing-impaired and hard-of-hearing students struggle to follow fast-paced lectures—especially when teachers explain complex technical terms like *Electrocardiogram*, *Biopotentials*, or *QRS Complex*. Existing captioning tools either miss domain vocabulary or require expensive hardware. Meet **VOXORA**: *Every voice deserves to be understood.*"

## 0:25–0:55 — VOXORA Interface & Classroom Experience
> "VOXORA is a voice-first inclusive learning platform built with React, TypeScript, Node.js, Socket.IO, and MySQL. A teacher creates a classroom in seconds, gets a 6-character join code and QR code, and selects **English** or **Tamil**."

## 0:55–1:35 — Actual Lecture Audio Upload & Transcription
> *(Open `/test`)* "Because my laptop microphone is damaged, VOXORA supports both mobile/external microphones and **server-side audio upload**. Let's upload a real Biomedical Engineering lecture recording (`classvoice_biomedical_lecture_sample.wav`). VOXORA transcribes the audio offline, displays timestamped segments, and saves them directly to MySQL."

## 1:35–2:05 — Smart Terminology, Needs Review & AI Notes
> "Notice how VOXORA automatically highlights subject-specific terms like **Electrocardiogram**, **Electrodes**, and **Biopotentials**—students can tap any term for its verified definition. Uncertain segments are flagged as **Needs Review** for teacher correction, and teachers can generate structured **Lecture Notes** and download **Audio**, **.TXT**, or **.VTT** captions."

## 2:05–2:35 — Classroom Sharing, Personal Library & Accessibility
> *(Open `/studio`, `/library`, `/social`)* "Students can record their own study sessions in the **Recording Studio** with a live waveform, manage private-by-default notes in their **Personal Learning Library**, and collaborate safely in **Study Groups**."

## 2:35–3:00 — Differentiation, Technology & Impact
> "VOXORA runs completely secret-free—no paid AI API keys required—and ships with a **Docker Compose** setup (`docker compose up --build`) and a downloadable **Chrome Extension**. VOXORA: *Every voice deserves to be understood.*"
