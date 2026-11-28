import { Router } from 'express';
import { prisma } from '../prismaClient';
import { v4 as uuidv4 } from 'uuid';

export const correctionRouter = Router();

// Add correction
correctionRouter.post('/', async (req, res) => {
  try {
    const { originalTerm, correctedTerm, teacherId, classroomId } = req.body;
    if (!originalTerm || !correctedTerm || !teacherId || !classroomId) {
      return res.status(400).json({ error: 'originalTerm, correctedTerm, teacherId, classroomId required' });
    }
    const correction = await prisma.correction.create({
      data: { id: uuidv4(), originalTerm, correctedTerm, teacherId, classroomId },
    });
    return res.json(correction);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get corrections for a classroom
correctionRouter.get('/classroom/:classroomId', async (req, res) => {
  try {
    const corrections = await prisma.correction.findMany({
      where: { classroomId: req.params.classroomId },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(corrections);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
