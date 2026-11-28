import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../prismaClient';
import { transcribeAudioFile } from '../services/transcriptionService';
import { findTermsInText, detectUncertainWords } from '../services/terminologyService';

export const uploadRouter = Router();

const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `upload_${Date.now()}${ext}`);
  },
});

const ALLOWED_TYPES = ['audio/mpeg', 'audio/wav', 'audio/mp3', 'audio/ogg', 'audio/webm', 'audio/x-wav', 'audio/mp4'];

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype) || file.originalname.match(/\.(mp3|wav|ogg|webm|m4a)$/i)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
    }
  },
});

// Upload audio file
uploadRouter.post('/', upload.single('audio'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No audio file uploaded' });
    return res.json({
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
      url: `/uploads/${req.file.filename}`,
      message: 'File uploaded successfully. Use the audio player to play it. Browser-based transcription requires Web Speech API support.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Transcribe an uploaded audio file
uploadRouter.post('/transcribe', async (req, res) => {
  try {
    const { filename, subject = 'Biomedical Engineering', language = 'en-IN', classroomId } = req.body;
    if (!filename) {
      return res.status(400).json({ error: 'filename is required' });
    }

    const safeName = path.basename(filename);
    const filePath = path.join(uploadsDir, safeName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Uploaded audio file not found' });
    }

    const result = await transcribeAudioFile(filePath, language);

    if (!result.segments || result.segments.length === 0) {
      return res.json({
        engine: result.engine,
        language: result.language,
        fullText: '',
        segments: [],
        highlightedTerms: [],
        message: 'No speech was detected in the uploaded audio file.',
      });
    }

    // Ensure a classroom exists in SQLite to associate transcripts with
    let targetClassroomId = classroomId;
    if (!targetClassroomId) {
      let testClassroom = await prisma.classroom.findUnique({ where: { code: 'AUDIOTEST' } });
      if (!testClassroom) {
        let systemUser = await prisma.user.findFirst({ where: { role: 'teacher' } });
        if (!systemUser) {
          systemUser = await prisma.user.create({
            data: { id: uuidv4(), displayName: 'Audio Test Teacher', role: 'teacher' },
          });
        }
        testClassroom = await prisma.classroom.create({
          data: {
            id: uuidv4(),
            code: 'AUDIOTEST',
            title: 'Audio Upload Testing Session',
            subject,
            language,
            teacherId: systemUser.id,
          },
        });
      }
      targetClassroomId = testClassroom.id;
    }

    const savedSegments = [];
    const allMatchedTerms = new Set<string>();

    for (const seg of result.segments) {
      const uncertain = detectUncertainWords(seg.text, seg.confidence);
      const status = uncertain.length > 0 ? 'needs_review' : 'ok';

      const saved = await prisma.transcript.create({
        data: {
          id: uuidv4(),
          classroomId: targetClassroomId,
          text: seg.text,
          confidence: seg.confidence,
          status,
        },
      });

      const matches = await findTermsInText(seg.text, subject);
      matches.forEach(m => allMatchedTerms.add(m.term));

      savedSegments.push({
        ...saved,
        start: seg.start,
        end: seg.end,
        highlightedTerms: matches.map(m => m.term),
      });
    }

    return res.json({
      engine: result.engine,
      language: result.language,
      fullText: result.fullText,
      segments: savedSegments,
      highlightedTerms: Array.from(allMatchedTerms),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Transcription failed' });
  }
});

// List uploads
uploadRouter.get('/', (_req, res) => {
  try {
    const files = fs.readdirSync(uploadsDir).map(f => ({
      filename: f,
      url: `/uploads/${f}`,
      size: fs.statSync(path.join(uploadsDir, f)).size,
    }));
    return res.json(files);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
