import { Router } from 'express';
import { prisma } from '../prismaClient';
import { v4 as uuidv4 } from 'uuid';

export const userRouter = Router();

// Get or create a user (simple session-based identity)
userRouter.post('/', async (req, res) => {
  try {
    const { displayName, role } = req.body;
    if (!displayName || !role) {
      return res.status(400).json({ error: 'displayName and role are required' });
    }
    const user = await prisma.user.create({
      data: { id: uuidv4(), displayName, role },
    });
    return res.json(user);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

userRouter.get('/:id', async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(user);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
