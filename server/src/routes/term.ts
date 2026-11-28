import { Router } from 'express';
import { prisma } from '../prismaClient';
import { v4 as uuidv4 } from 'uuid';

export const termRouter = Router();

// Get terms by subject
termRouter.get('/', async (req, res) => {
  try {
    const { subject } = req.query;
    const terms = await prisma.term.findMany({
      where: subject ? { subject: subject as string } : undefined,
      orderBy: { term: 'asc' },
    });
    return res.json(terms);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get a single term by ID
termRouter.get('/:id', async (req, res) => {
  try {
    const term = await prisma.term.findUnique({ where: { id: req.params.id } });
    if (!term) return res.status(404).json({ error: 'Term not found' });
    return res.json(term);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Add term
termRouter.post('/', async (req, res) => {
  try {
    const { term, definition, subject } = req.body;
    if (!term || !definition || !subject) {
      return res.status(400).json({ error: 'term, definition, and subject are required' });
    }
    const created = await prisma.term.create({
      data: { id: uuidv4(), term, definition, subject, verified: true },
    });
    return res.json(created);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update term
termRouter.patch('/:id', async (req, res) => {
  try {
    const { term, definition, verified } = req.body;
    const updated = await prisma.term.update({
      where: { id: req.params.id },
      data: {
        ...(term !== undefined ? { term } : {}),
        ...(definition !== undefined ? { definition } : {}),
        ...(verified !== undefined ? { verified } : {}),
      },
    });
    return res.json(updated);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete term
termRouter.delete('/:id', async (req, res) => {
  try {
    await prisma.term.delete({ where: { id: req.params.id } });
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Match terms in text
termRouter.post('/match', async (req, res) => {
  try {
    const { text, subject } = req.body;
    if (!text || !subject) return res.status(400).json({ error: 'text and subject required' });
    const { findTermsInText } = await import('../services/terminologyService');
    const matches = await findTermsInText(text, subject);
    return res.json(matches);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});
