import express from 'express';
import http from 'http';
import cors from 'cors';
import path from 'path';
import { Server as SocketServer } from 'socket.io';
import { classroomRouter } from './routes/classroom';
import { transcriptRouter } from './routes/transcript';
import { bookmarkRouter } from './routes/bookmark';
import { termRouter } from './routes/term';
import { correctionRouter } from './routes/correction';
import { userRouter } from './routes/user';
import { uploadRouter } from './routes/upload';
import { recordingRouter } from './routes/recording';
import { noteRouter } from './routes/note';
import { socialRouter } from './routes/social';
import { registerSocketHandlers } from './services/socketService';
import { seedTerms } from './services/termSeed';

const app = express();
const server = http.createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const PORT = parseInt(process.env.PORT || '3001', 10);

const io = new SocketServer(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  },
});

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/users', userRouter);
app.use('/api/classrooms', classroomRouter);
app.use('/api/transcripts', transcriptRouter);
app.use('/api/bookmarks', bookmarkRouter);
app.use('/api/terms', termRouter);
app.use('/api/corrections', correctionRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/recordings', recordingRouter);
app.use('/api/notes', noteRouter);
app.use('/api/social', socialRouter);

// Health
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString(), version: '1.0.0' });
});

// Socket.IO
registerSocketHandlers(io);

// Start
server.listen(PORT, '0.0.0.0', async () => {
  console.log(`\n🎙️  ClassVoice Server running at http://0.0.0.0:${PORT}`);
  console.log(`   Client URL: ${CLIENT_URL}`);
  await seedTerms();
  console.log('📚  Terminology database seeded.\n');
});

export { io };
