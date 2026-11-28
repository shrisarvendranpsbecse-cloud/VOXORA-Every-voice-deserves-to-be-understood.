import { Router } from 'express';
import { prisma } from '../prismaClient';
import { v4 as uuidv4 } from 'uuid';

export const recordingRouter = Router();

// Create recording metadata
recordingRouter.post('/', async (req, res) => {
  try {
    const { title, filename, url, duration, mimeType, type, isPrivate, ownerId, classroomId, transcriptText } = req.body;
    if (!title || !filename || !url || !ownerId) {
      return res.status(400).json({ error: 'title, filename, url, and ownerId are required' });
    }
    const rec = await prisma.recording.create({
      data: {
        id: uuidv4(),
        title,
        filename,
        url,
        duration: duration ?? 0,
        mimeType: mimeType || 'audio/webm',
        type: type || 'personal',
        isPrivate: isPrivate !== undefined ? Boolean(isPrivate) : true,
        ownerId,
        classroomId: classroomId || null,
        transcriptText: transcriptText || null,
      },
    });
    return res.json(rec);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get personal recordings for a user (owner only)
recordingRouter.get('/user/:userId', async (req, res) => {
  try {
    const recordings = await prisma.recording.findMany({
      where: { ownerId: req.params.userId },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(recordings);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get classroom recordings (only non-private classroom recordings)
recordingRouter.get('/classroom/:classroomId', async (req, res) => {
  try {
    const recordings = await prisma.recording.findMany({
      where: { classroomId: req.params.classroomId, isPrivate: false },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(recordings);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Rename or update privacy (owner check)
recordingRouter.patch('/:id', async (req, res) => {
  try {
    const { ownerId, title, isPrivate, transcriptText } = req.body;
    const existing = await prisma.recording.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Recording not found' });
    if (ownerId && existing.ownerId !== ownerId) {
      return res.status(403).json({ error: 'Unauthorized: only the owner can modify this recording' });
    }
    const updated = await prisma.recording.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(isPrivate !== undefined ? { isPrivate: Boolean(isPrivate) } : {}),
        ...(transcriptText !== undefined ? { transcriptText } : {}),
      },
    });
    return res.json(updated);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete recording (owner check)
recordingRouter.delete('/:id', async (req, res) => {
  try {
    const ownerId = req.query.ownerId as string | undefined;
    const existing = await prisma.recording.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Recording not found' });
    if (ownerId && existing.ownerId !== ownerId) {
      return res.status(403).json({ error: 'Unauthorized: only the owner can delete this recording' });
    }
    await prisma.recording.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
