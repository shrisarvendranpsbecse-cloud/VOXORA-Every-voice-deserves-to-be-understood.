import { Router } from 'express';
import { prisma } from '../prismaClient';
import { v4 as uuidv4 } from 'uuid';
import { findTermsInText, detectUncertainWords } from '../services/terminologyService';

export const transcriptRouter = Router();

// Add transcript segment
transcriptRouter.post('/', async (req, res) => {
  try {
    const { classroomId, text, confidence, subject } = req.body;
    if (!classroomId || !text) {
      return res.status(400).json({ error: 'classroomId and text are required' });
    }

    const classroom = await prisma.classroom.findUnique({ where: { id: classroomId } });
    if (!classroom) return res.status(404).json({ error: 'Classroom not found' });

    const subjectToUse = subject || classroom.subject;
    const uncertain = detectUncertainWords(text, confidence);
    const status = uncertain.length > 0 ? 'needs_review' : 'ok';

    const segment = await prisma.transcript.create({
      data: { id: uuidv4(), classroomId, text, confidence: confidence ?? null, status },
    });

    // Find highlighted terms
    const terms = await findTermsInText(text, subjectToUse);

    return res.json({ ...segment, highlightedTerms: terms.map(t => t.term) });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get all transcript segments for a classroom
transcriptRouter.get('/classroom/:classroomId', async (req, res) => {
  try {
    const segments = await prisma.transcript.findMany({
      where: { classroomId: req.params.classroomId },
      orderBy: { timestamp: 'asc' },
    });
    return res.json(segments);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update transcript status or text (correction)
transcriptRouter.patch('/:id', async (req, res) => {
  try {
    const { text, status } = req.body;
    const segment = await prisma.transcript.update({
      where: { id: req.params.id },
      data: { ...(text !== undefined ? { text } : {}), ...(status !== undefined ? { status } : {}) },
    });
    return res.json(segment);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Mark segment as important
transcriptRouter.patch('/:id/important', async (req, res) => {
  try {
    const segment = await prisma.transcript.update({
      where: { id: req.params.id },
      data: { status: 'important' },
    });
    return res.json(segment);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
