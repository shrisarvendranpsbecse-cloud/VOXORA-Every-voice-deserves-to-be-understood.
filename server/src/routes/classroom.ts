import { Router } from 'express';
import { prisma } from '../prismaClient';
import { v4 as uuidv4 } from 'uuid';

export const classroomRouter = Router();

function generateCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// Create classroom
classroomRouter.post('/', async (req, res) => {
  try {
    const { title, subject, language, teacherId } = req.body;
    if (!title || !subject || !teacherId) {
      return res.status(400).json({ error: 'title, subject, and teacherId are required' });
    }
    const teacher = await prisma.user.findUnique({ where: { id: teacherId } });
    if (!teacher) {
      return res.status(401).json({ error: 'Teacher user not found. Please sign in again.' });
    }
    let code = generateCode();
    // Ensure uniqueness
    while (await prisma.classroom.findUnique({ where: { code } })) {
      code = generateCode();
    }
    const classroom = await prisma.classroom.create({
      data: { id: uuidv4(), code, title, subject, language: language || 'en-IN', teacherId },
    });
    return res.json(classroom);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get classroom by code
classroomRouter.get('/code/:code', async (req, res) => {
  try {
    const classroom = await prisma.classroom.findUnique({
      where: { code: req.params.code.toUpperCase() },
      include: { teacher: true },
    });
    if (!classroom) return res.status(404).json({ error: 'Invalid classroom code' });
    return res.json(classroom);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get classroom by ID
classroomRouter.get('/:id', async (req, res) => {
  try {
    const classroom = await prisma.classroom.findUnique({
      where: { id: req.params.id },
      include: { teacher: true },
    });
    if (!classroom) return res.status(404).json({ error: 'Classroom not found' });
    return res.json(classroom);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// End session
classroomRouter.patch('/:id/end', async (req, res) => {
  try {
    const classroom = await prisma.classroom.update({
      where: { id: req.params.id },
      data: { status: 'ended', endedAt: new Date() },
    });
    return res.json(classroom);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// List classrooms by teacher
classroomRouter.get('/teacher/:teacherId', async (req, res) => {
  try {
    const classrooms = await prisma.classroom.findMany({
      where: { teacherId: req.params.teacherId },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(classrooms);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
