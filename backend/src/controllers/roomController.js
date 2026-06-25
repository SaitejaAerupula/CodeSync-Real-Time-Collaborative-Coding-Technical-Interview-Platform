const Room = require('../models/Room');
const Message = require('../models/Message');
const CodeSnapshot = require('../models/CodeSnapshot');
const CodeExecution = require('../models/CodeExecution');
const InterviewReport = require('../models/InterviewReport');
const InterviewRecording = require('../models/InterviewRecording');
const codeExecutionService = require('../services/codeExecutionService');
const testRunnerService = require('../services/testRunnerService');
const RoomTimeline = require('../models/RoomTimeline');
const Problem = require('../models/Problem');
const AppError = require('../utils/AppError');

exports.createRoom = async (req, res, next) => {
  try {
    const { title, problemId, scheduledAt } = req.body;
    const room = await Room.create({
      title: title || 'Coding Session',
      createdBy: req.user.id,
      problemId,
      scheduledAt,
    });

    res.status(201).json({ success: true, data: { room } });
  } catch (err) {
    next(err);
  }
};

exports.joinRoom = async (req, res, next) => {
  try {
    const { roomCode } = req.params;
    const room = await Room.findByCode(roomCode);

    if (!room) {
      throw new AppError('Room not found', 404);
    }
    if (room.status === 'closed') {
      throw new AppError('Room is closed', 400);
    }

    const participantRole =
      req.user.role === 'interviewer' ? 'interviewer' :
      req.user.role === 'admin' ? 'observer' : 'candidate';

    await Room.addParticipant(room.id, req.user.id, participantRole);

    if (room.status === 'waiting') {
      await Room.updateStatus(room.id, 'active');
    }

    const participants = await Room.getParticipants(room.id);
    const messages = await Message.getByRoom(room.id);
    const latestCode = await CodeSnapshot.getLatest(room.id);

    res.json({
      success: true,
      data: { room, participants, messages, latestCode },
    });
  } catch (err) {
    next(err);
  }
};

exports.getRoom = async (req, res, next) => {
  try {
    const room = await Room.findByCode(req.params.roomCode);
    if (!room) throw new AppError('Room not found', 404);

    const participants = await Room.getParticipants(room.id);
    const messages = await Message.getByRoom(room.id);
    const snapshots = await CodeSnapshot.getByRoom(room.id);
    const executions = await CodeExecution.getByRoom(room.id);
    const report = await InterviewReport.findByRoom(room.id);

    res.json({
      success: true,
      data: { room, participants, messages, snapshots, executions, report },
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyRooms = async (req, res, next) => {
  try {
    const { status, page, limit } = req.query;
    const result = await Room.getUserRooms(req.user.id, {
      status,
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 10,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

exports.closeRoom = async (req, res, next) => {
  try {
    const room = await Room.findByCode(req.params.roomCode);
    if (!room) throw new AppError('Room not found', 404);

    if (room.created_by !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Only the host can close this room', 403);
    }

    const messages = await Message.getByRoom(room.id, { limit: 1000 });
    const snapshots = await CodeSnapshot.getByRoom(room.id);
    const executions = await CodeExecution.getByRoom(room.id);

    const startedAt = room.started_at ? new Date(room.started_at) : new Date(room.created_at);
    const durationSeconds = Math.floor((Date.now() - startedAt.getTime()) / 1000);

    await InterviewRecording.create({
      roomId: room.id,
      snapshotData: snapshots,
      chatHistory: messages,
      executionHistory: executions,
      durationSeconds,
    });

    await Room.updateStatus(room.id, 'closed');

    res.json({ success: true, message: 'Room closed and recording saved' });
  } catch (err) {
    next(err);
  }
};

exports.runCode = async (req, res, next) => {
  try {
    const { code, language } = req.body;
    const room = await Room.findByCode(req.params.roomCode);
    if (!room) throw new AppError('Room not found', 404);

    const result = await codeExecutionService.execute(code, language);

    const execution = await CodeExecution.create({
      roomId: room.id,
      userId: req.user.id,
      codeContent: code,
      language,
      output: result.output,
      error: result.error,
      executionTimeMs: result.executionTimeMs,
      status: result.status === 'success' && !result.error ? 'success' : result.status === 'error' ? 'error' : 'timeout',
    });

    res.json({ success: true, data: { execution } });
  } catch (err) {
    next(err);
  }
};

exports.submitReport = async (req, res, next) => {
  try {
    const { score, feedback, privateNotes, candidateId } = req.body;
    const room = await Room.findByCode(req.params.roomCode);
    if (!room) throw new AppError('Room not found', 404);

    if (req.user.role !== 'interviewer' && req.user.role !== 'admin') {
      throw new AppError('Only interviewers can submit reports', 403);
    }

    const startedAt = room.started_at ? new Date(room.started_at) : new Date(room.created_at);
    const durationMinutes = Math.floor((Date.now() - startedAt.getTime()) / 60000);

    const report = await InterviewReport.create({
      roomId: room.id,
      candidateId,
      interviewerId: req.user.id,
      score,
      feedback,
      privateNotes,
      durationMinutes,
    });

    await Room.updateStatus(room.id, 'completed');

    res.json({ success: true, data: { report } });
  } catch (err) {
    next(err);
  }
};

exports.getRecording = async (req, res, next) => {
  try {
    const room = await Room.findByCode(req.params.roomCode);
    if (!room) throw new AppError('Room not found', 404);

    const recording = await InterviewRecording.findByRoom(room.id);
    if (!recording) throw new AppError('No recording found', 404);

    res.json({ success: true, data: { recording } });
  } catch (err) {
    next(err);
  }
};

exports.submitTests = async (req, res, next) => {
  try {
    const { code, language, customTests, includeHidden } = req.body;
    const room = await Room.findByCode(req.params.roomCode);
    if (!room) throw new AppError('Room not found', 404);

    let testCases = [];
    if (room.problem_id) {
      const problem = await Problem.findById(room.problem_id);
      testCases = problem?.test_cases || [];
    }

    const suite = await testRunnerService.runTestSuite(
      code,
      language || 'javascript',
      testCases,
      { includeHidden: !!includeHidden, customTests: customTests || [] }
    );

    const summary = suite.results
      .map((r) => `${r.name}: ${r.passed ? 'PASS' : 'FAIL'}`)
      .join('\n');

    const execution = await CodeExecution.create({
      roomId: room.id,
      userId: req.user.id,
      codeContent: code,
      language,
      output: summary,
      error: suite.allPassed ? null : 'Some tests failed',
      executionTimeMs: suite.maxTimeMs,
      memoryKb: suite.maxMemoryKb,
      testsPassed: suite.passed,
      testsTotal: suite.total,
      testResults: suite.results,
      status: suite.allPassed ? 'success' : 'error',
    });

    await RoomTimeline.create({
      roomId: room.id,
      userId: req.user.id,
      eventType: 'execution',
      eventData: { executionId: execution.id, passed: suite.passed, total: suite.total },
    });

    res.json({ success: true, data: { suite, execution } });
  } catch (err) {
    next(err);
  }
};

exports.getReplay = async (req, res, next) => {
  try {
    const room = await Room.findByCode(req.params.roomCode);
    if (!room) throw new AppError('Room not found', 404);

    const replay = await RoomTimeline.buildReplayTimeline(room.id);
    const recording = await InterviewRecording.findByRoom(room.id);

    res.json({
      success: true,
      data: {
        room: { id: room.id, title: room.title, room_code: room.room_code, status: room.status },
        replay,
        recording,
      },
    });
  } catch (err) {
    next(err);
  }
};
