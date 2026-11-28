import { Router } from 'express';
import { prisma } from '../prismaClient';
import { v4 as uuidv4 } from 'uuid';
import { generateStructuredNotes } from '../services/noteGeneratorService';

export const noteRouter = Router();

// Generate AI notes from transcript text and save as draft
noteRouter.post('/generate', async (req, res) => {
  try {
    const { transcriptText, title, subject, ownerId, classroomId, recordingId, isPrivate } = req.body;
    if (!transcriptText || !subject || !ownerId) {
      return res.status(400).json({ error: 'transcriptText, subject, and ownerId are required' });
    }

    const generated = await generateStructuredNotes(transcriptText, title || `${subject} Notes`, subject);

    const note = await prisma.lectureNote.create({
      data: {
        id: uuidv4(),
        title: generated.title,
        subject: generated.subject,
        overview: generated.overview,
        conceptsJson: JSON.stringify(generated.concepts),
        definitionsJson: JSON.stringify(generated.definitions),
        terminologyJson: JSON.stringify(generated.terminology),
        summary: generated.summary,
        status: 'draft',
        isPrivate: isPrivate !== undefined ? Boolean(isPrivate) : true,
        ownerId,
        classroomId: classroomId || null,
        recordingId: recordingId || null,
      },
    });

    return res.json({ ...note, generatorMode: generated.generatorMode });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get personal notes for a user
noteRouter.get('/user/:userId', async (req, res) => {
  try {
    const notes = await prisma.lectureNote.findMany({
      where: { ownerId: req.params.userId },
      orderBy: { updatedAt: 'desc' },
    });
    return res.json(notes);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get published classroom notes (students only see published)
noteRouter.get('/classroom/:classroomId', async (req, res) => {
  try {
    const includeDrafts = req.query.role === 'teacher';
    const notes = await prisma.lectureNote.findMany({
      where: {
        classroomId: req.params.classroomId,
        ...(includeDrafts ? {} : { status: 'published' }),
      },
      orderBy: { updatedAt: 'desc' },
    });
    return res.json(notes);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Edit note (owner check)
noteRouter.patch('/:id', async (req, res) => {
  try {
    const { ownerId, title, overview, summary, conceptsJson, definitionsJson, isPrivate } = req.body;
    const existing = await prisma.lectureNote.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Note not found' });
    if (ownerId && existing.ownerId !== ownerId) {
      return res.status(403).json({ error: 'Unauthorized: only the owner can edit this note' });
    }
    const updated = await prisma.lectureNote.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(overview !== undefined ? { overview } : {}),
        ...(summary !== undefined ? { summary } : {}),
        ...(conceptsJson !== undefined ? { conceptsJson } : {}),
        ...(definitionsJson !== undefined ? { definitionsJson } : {}),
        ...(isPrivate !== undefined ? { isPrivate: Boolean(isPrivate) } : {}),
      },
    });
    return res.json(updated);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Teacher publishes approved note to classroom
noteRouter.patch('/:id/publish', async (req, res) => {
  try {
    const { ownerId } = req.body;
    const existing = await prisma.lectureNote.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Note not found' });
    if (ownerId && existing.ownerId !== ownerId) {
      return res.status(403).json({ error: 'Unauthorized: only the owner can publish this note' });
    }
    const updated = await prisma.lectureNote.update({
      where: { id: req.params.id },
      data: { status: 'published', isPrivate: false },
    });
    return res.json(updated);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete note (owner check)
noteRouter.delete('/:id', async (req, res) => {
  try {
    const ownerId = req.query.ownerId as string | undefined;
    const existing = await prisma.lectureNote.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Note not found' });
    if (ownerId && existing.ownerId !== ownerId) {
      return res.status(403).json({ error: 'Unauthorized: only the owner can delete this note' });
    }
    await prisma.lectureNote.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
