const Room = require('../models/Room');
const Message = require('../models/Message');
const CodeSnapshot = require('../models/CodeSnapshot');
const CodeExecution = require('../models/CodeExecution');
const RoomTimeline = require('../models/RoomTimeline');
const codeExecutionService = require('../services/codeExecutionService');
const testRunnerService = require('../services/testRunnerService');
const Problem = require('../models/Problem');

const roomStates = new Map();

const getRoomState = (roomId) => {
  if (!roomStates.has(roomId)) {
    roomStates.set(roomId, {
      code: '',
      language: 'javascript',
      typingUsers: new Set(),
      participants: new Map(),
      whiteboardStrokes: [],
    });
  }
  return roomStates.get(roomId);
};

const setupSocketHandlers = (io) => {
  io.on('connection', (socket) => {
    const user = socket.user;
    console.log(`User connected: ${user.name} (${socket.id})`);

    socket.on('createRoom', async (data, callback) => {
      try {
        const room = await Room.create({
          title: data.title || 'Coding Session',
          createdBy: user.id,
          problemId: data.problemId,
          scheduledAt: data.scheduledAt,
        });

        socket.join(`room:${room.id}`);
        const state = getRoomState(room.id);
        state.participants.set(user.id, { name: user.name, role: user.role, socketId: socket.id });

        if (data.problemId) {
          const problemRoom = await Room.findById(room.id);
          if (problemRoom?.starter_code) {
            const starter = typeof problemRoom.starter_code === 'string'
              ? JSON.parse(problemRoom.starter_code)
              : problemRoom.starter_code;
            state.code = starter.javascript || starter.python || starter.java || '';
            state.language = 'javascript';
          }
        }

        callback?.({ success: true, room });
        io.to(`room:${room.id}`).emit('roomCreated', { room, host: user });
      } catch (err) {
        callback?.({ success: false, message: err.message });
      }
    });

    socket.on('joinRoom', async (data, callback) => {
      try {
        const room = await Room.findByCode(data.roomCode);
        if (!room) {
          return callback?.({ success: false, message: 'Room not found' });
        }
        if (room.status === 'closed') {
          return callback?.({ success: false, message: 'Room is closed' });
        }

        const participantRole =
          user.role === 'interviewer' ? 'interviewer' :
          user.role === 'admin' ? 'observer' : 'candidate';

        await Room.addParticipant(room.id, user.id, participantRole);

        if (room.status === 'waiting') {
          await Room.updateStatus(room.id, 'active');
        }

        socket.join(`room:${room.id}`);
        const state = getRoomState(room.id);
        state.participants.set(user.id, { name: user.name, role: user.role, socketId: socket.id });

        const systemMsg = await Message.create({
          roomId: room.id,
          senderId: null,
          message: `${user.name} joined the room`,
          messageType: 'system',
        });

        const participants = await Room.getParticipants(room.id);
        const messages = await Message.getByRoom(room.id);

        io.to(`room:${room.id}`).emit('userJoined', { user, participants });
        io.to(`room:${room.id}`).emit('chatMessage', { message: systemMsg });

        callback?.({
          success: true,
          room,
          participants,
          messages,
          code: state.code,
          language: state.language,
          whiteboardStrokes: state.whiteboardStrokes,
        });
      } catch (err) {
        callback?.({ success: false, message: err.message });
      }
    });

    socket.on('leaveRoom', async (data) => {
      try {
        const room = await Room.findByCode(data.roomCode);
        if (!room) return;

        await Room.removeParticipant(room.id, user.id);
        socket.leave(`room:${room.id}`);

        const state = getRoomState(room.id);
        state.participants.delete(user.id);
        state.typingUsers.delete(user.id);

        const systemMsg = await Message.create({
          roomId: room.id,
          senderId: null,
          message: `${user.name} left the room`,
          messageType: 'system',
        });

        const participants = await Room.getParticipants(room.id);
        io.to(`room:${room.id}`).emit('userLeft', { user, participants });
        io.to(`room:${room.id}`).emit('chatMessage', { message: systemMsg });
      } catch (err) {
        console.error('leaveRoom error:', err.message);
      }
    });

    socket.on('codeChange', async (data) => {
      try {
        const room = await Room.findByCode(data.roomCode);
        if (!room || room.status === 'closed') return;

        const state = getRoomState(room.id);
        state.code = data.code;
        state.language = data.language || state.language;

        socket.to(`room:${room.id}`).emit('codeChange', {
          code: data.code,
          language: data.language,
          userId: user.id,
          userName: user.name,
        });

        if (data.save) {
          const snapshot = await CodeSnapshot.create({
            roomId: room.id,
            userId: user.id,
            codeContent: data.code,
            language: data.language || state.language,
          });
          try {
            await RoomTimeline.create({
              roomId: room.id,
              userId: user.id,
              eventType: 'code_change',
              eventData: { code: data.code, language: data.language, snapshotId: snapshot.id },
            });
          } catch {
            // timeline table may not exist yet
          }
        }
      } catch (err) {
        console.error('codeChange error:', err.message);
      }
    });

    socket.on('userTyping', (data) => {
      const room = data.roomCode;
      if (!room) return;
      socket.to(`room:${data.roomId || room}`).emit('userTyping', {
        userId: user.id,
        userName: user.name,
        isTyping: data.isTyping,
      });
    });

    socket.on('chatMessage', async (data, callback) => {
      try {
        const room = await Room.findByCode(data.roomCode);
        if (!room) return callback?.({ success: false, message: 'Room not found' });

        const message = await Message.create({
          roomId: room.id,
          senderId: user.id,
          message: data.message,
          messageType: 'user',
        });

        const fullMessage = await Message.findById(message.id);
        io.to(`room:${room.id}`).emit('chatMessage', { message: fullMessage });
        callback?.({ success: true, message: fullMessage });
      } catch (err) {
        callback?.({ success: false, message: err.message });
      }
    });

    socket.on('codeRun', async (data, callback) => {
      try {
        const room = await Room.findByCode(data.roomCode);
        if (!room) return callback?.({ success: false, message: 'Room not found' });

        let result;
        let testMeta = {};

        if (data.runTests) {
          let testCases = [];
          if (room.problem_id) {
            const problem = await Problem.findById(room.problem_id);
            testCases = problem?.test_cases || [];
          }
          const suite = await testRunnerService.runTestSuite(
            data.code,
            data.language,
            testCases,
            { includeHidden: !!data.includeHidden, customTests: data.customTests || [] }
          );
          result = {
            output: suite.results.map((r) => `${r.name}: ${r.passed ? 'PASS' : 'FAIL'}`).join('\n'),
            error: suite.allPassed ? null : 'Some tests failed',
            status: suite.allPassed ? 'success' : 'error',
            executionTimeMs: suite.maxTimeMs,
          };
          testMeta = {
            memoryKb: suite.maxMemoryKb,
            testsPassed: suite.passed,
            testsTotal: suite.total,
            testResults: suite.results,
          };
        } else {
          result = await codeExecutionService.execute(data.code, data.language);
        }

        const execution = await CodeExecution.create({
          roomId: room.id,
          userId: user.id,
          codeContent: data.code,
          language: data.language,
          output: result.output,
          error: result.error,
          executionTimeMs: result.executionTimeMs,
          status: result.status === 'success' && !result.error ? 'success' : 'error',
          ...testMeta,
        });

        io.to(`room:${room.id}`).emit('codeRunResult', {
          execution,
          userId: user.id,
          userName: user.name,
        });

        callback?.({ success: true, execution });
      } catch (err) {
        callback?.({ success: false, message: err.message });
      }
    });

    socket.on('whiteboardStroke', async (data) => {
      try {
        const room = await Room.findByCode(data.roomCode);
        if (!room) return;

        const state = getRoomState(room.id);
        const stroke = { ...data.stroke, userId: user.id, userName: user.name };
        state.whiteboardStrokes.push(stroke);

        socket.to(`room:${room.id}`).emit('whiteboardStroke', { stroke });

        try {
          await RoomTimeline.create({
            roomId: room.id,
            userId: user.id,
            eventType: 'whiteboard',
            eventData: stroke,
          });
        } catch {
          // ignore if migration not applied
        }
      } catch (err) {
        console.error('whiteboardStroke error:', err.message);
      }
    });

    socket.on('whiteboardClear', async (data) => {
      try {
        const room = await Room.findByCode(data.roomCode);
        if (!room) return;

        const state = getRoomState(room.id);
        state.whiteboardStrokes = [];
        io.to(`room:${room.id}`).emit('whiteboardClear', { userId: user.id });
      } catch (err) {
        console.error('whiteboardClear error:', err.message);
      }
    });

    socket.on('webrtcOffer', (data) => {
      socket.to(`room:${data.roomId}`).emit('webrtcOffer', {
        offer: data.offer,
        senderId: user.id,
        senderName: user.name,
      });
    });

    socket.on('webrtcAnswer', (data) => {
      socket.to(`room:${data.roomId}`).emit('webrtcAnswer', {
        answer: data.answer,
        senderId: user.id,
        targetId: data.targetId,
      });
    });

    socket.on('webrtcIceCandidate', (data) => {
      socket.to(`room:${data.roomId}`).emit('webrtcIceCandidate', {
        candidate: data.candidate,
        senderId: user.id,
        targetId: data.targetId,
      });
    });

    socket.on('webrtcLeave', (data) => {
      socket.to(`room:${data.roomId}`).emit('webrtcLeave', { userId: user.id, userName: user.name });
    });

    socket.on('roomClosed', async (data, callback) => {
      try {
        const room = await Room.findByCode(data.roomCode);
        if (!room) return callback?.({ success: false, message: 'Room not found' });

        if (room.created_by !== user.id && user.role !== 'admin') {
          return callback?.({ success: false, message: 'Unauthorized' });
        }

        await Room.updateStatus(room.id, 'closed');
        roomStates.delete(room.id);

        io.to(`room:${room.id}`).emit('roomClosed', { roomCode: data.roomCode });
        callback?.({ success: true });
      } catch (err) {
        callback?.({ success: false, message: err.message });
      }
    });

    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${user.name} (${socket.id})`);

      for (const [roomId, state] of roomStates.entries()) {
        if (state.participants.has(user.id)) {
          state.participants.delete(user.id);
          state.typingUsers.delete(user.id);

          try {
            await Room.removeParticipant(roomId, user.id);
            const participants = await Room.getParticipants(roomId);

            const systemMsg = await Message.create({
              roomId,
              senderId: null,
              message: `${user.name} disconnected`,
              messageType: 'system',
            });

            io.to(`room:${roomId}`).emit('userLeft', { user, participants });
            io.to(`room:${roomId}`).emit('chatMessage', { message: systemMsg });
          } catch (err) {
            console.error('disconnect cleanup error:', err.message);
          }
        }
      }
    });
  });
};

module.exports = { setupSocketHandlers, getRoomState };
