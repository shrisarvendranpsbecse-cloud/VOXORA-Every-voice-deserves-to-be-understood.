import { Router } from 'express';
import { prisma } from '../prismaClient';
import { v4 as uuidv4 } from 'uuid';

export const bookmarkRouter = Router();

// Add bookmark
bookmarkRouter.post('/', async (req, res) => {
  try {
    const { studentId, transcriptId, note } = req.body;
    if (!studentId || !transcriptId) {
      return res.status(400).json({ error: 'studentId and transcriptId are required' });
    }
    // Prevent duplicate bookmarks
    const existing = await prisma.bookmark.findFirst({
      where: { studentId, transcriptId },
    });
    if (existing) return res.json(existing);

    const bookmark = await prisma.bookmark.create({
      data: { id: uuidv4(), studentId, transcriptId, note: note ?? null },
      include: { transcript: true },
    });
    return res.json(bookmark);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get bookmarks for a student
bookmarkRouter.get('/student/:studentId', async (req, res) => {
  try {
    const bookmarks = await prisma.bookmark.findMany({
      where: { studentId: req.params.studentId },
      include: { transcript: true },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(bookmarks);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete bookmark
bookmarkRouter.delete('/:id', async (req, res) => {
  try {
    await prisma.bookmark.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
