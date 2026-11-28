import { Server, Socket } from 'socket.io';

interface ClassroomRoom {
  teacherSocketId: string | null;
  students: Set<string>;
}

const rooms = new Map<string, ClassroomRoom>();

export function registerSocketHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log(`[Socket] Connected: ${socket.id}`);

    // ─── Teacher creates / joins their own classroom room ───
    socket.on('teacher:join', ({ classroomCode }: { classroomCode: string }) => {
      socket.join(classroomCode);
      if (!rooms.has(classroomCode)) {
        rooms.set(classroomCode, { teacherSocketId: socket.id, students: new Set() });
      } else {
        rooms.get(classroomCode)!.teacherSocketId = socket.id;
      }
      socket.data.role = 'teacher';
      socket.data.classroomCode = classroomCode;
      io.to(classroomCode).emit('room:status', {
        teacher: true,
        students: rooms.get(classroomCode)?.students.size ?? 0,
      });
      console.log(`[Socket] Teacher joined room: ${classroomCode}`);
    });

    // ─── Student joins classroom room ───
    socket.on('student:join', ({ classroomCode, studentId }: { classroomCode: string; studentId: string }) => {
      socket.join(classroomCode);
      if (!rooms.has(classroomCode)) {
        rooms.set(classroomCode, { teacherSocketId: null, students: new Set() });
      }
      rooms.get(classroomCode)!.students.add(socket.id);
      socket.data.role = 'student';
      socket.data.classroomCode = classroomCode;
      socket.data.studentId = studentId;
      io.to(classroomCode).emit('room:status', {
        teacher: !!rooms.get(classroomCode)?.teacherSocketId,
        students: rooms.get(classroomCode)?.students.size ?? 0,
      });
      console.log(`[Socket] Student ${studentId} joined room: ${classroomCode}`);
    });

    // ─── New transcript segment from teacher ───
    socket.on('transcript:new', (payload: {
      classroomCode: string;
      segment: {
        id: string;
        text: string;
        timestamp: string;
        status: string;
        highlightedTerms?: string[];
      };
    }) => {
      socket.to(payload.classroomCode).emit('transcript:new', payload.segment);
    });

    // ─── Transcript status update (needs_review, corrected, important) ───
    socket.on('transcript:update', (payload: {
      classroomCode: string;
      transcriptId: string;
      text?: string;
      status?: string;
      highlightedTerms?: string[];
    }) => {
      io.to(payload.classroomCode).emit('transcript:update', payload);
    });

    // ─── Voice command broadcast ───
    socket.on('command:executed', (payload: { classroomCode: string; command: string; message: string }) => {
      io.to(payload.classroomCode).emit('command:executed', { command: payload.command, message: payload.message });
    });

    // ─── Session status (started / stopped) ───
    socket.on('session:status', (payload: { classroomCode: string; status: 'started' | 'stopped' }) => {
      io.to(payload.classroomCode).emit('session:status', payload);
    });

    // ─── Correction applied ───
    socket.on('correction:applied', (payload: {
      classroomCode: string;
      transcriptId: string;
      originalTerm: string;
      correctedTerm: string;
      correctedText: string;
    }) => {
      io.to(payload.classroomCode).emit('correction:applied', payload);
    });

    // ─── Microphone remote audio chunk (phone → server → students) ───
    socket.on('audio:chunk', (payload: { classroomCode: string; chunk: ArrayBuffer }) => {
      socket.to(payload.classroomCode).emit('audio:chunk', payload.chunk);
    });

    // ─── Disconnect cleanup ───
    socket.on('disconnect', () => {
      const code = socket.data.classroomCode;
      if (code && rooms.has(code)) {
        const room = rooms.get(code)!;
        if (socket.data.role === 'teacher') {
          room.teacherSocketId = null;
        } else {
          room.students.delete(socket.id);
        }
        io.to(code).emit('room:status', {
          teacher: !!room.teacherSocketId,
          students: room.students.size,
        });
      }
      console.log(`[Socket] Disconnected: ${socket.id}`);
    });
  });
}
