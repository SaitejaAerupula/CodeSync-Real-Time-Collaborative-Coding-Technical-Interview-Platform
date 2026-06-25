const User = require('../models/User');
const Room = require('../models/Room');
const Problem = require('../models/Problem');
const AnalyticsService = require('../services/analyticsService');
const AppError = require('../utils/AppError');

exports.getUsers = async (req, res, next) => {
  try {
    const { page, limit, role, search } = req.query;
    const result = await User.findAll({
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 10,
      role,
      search,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const user = await User.update(req.params.id, req.body);
    if (!user) throw new AppError('User not found', 404);
    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    if (parseInt(req.params.id) === req.user.id) {
      throw new AppError('Cannot delete your own account', 400);
    }
    const deleted = await User.delete(req.params.id);
    if (!deleted) throw new AppError('User not found', 404);
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getRooms = async (req, res, next) => {
  try {
    const result = await Room.getAll({
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10,
      status: req.query.status,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

exports.moderateRoom = async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) throw new AppError('Room not found', 404);

    const { status } = req.body;
    const updated = await Room.updateStatus(room.id, status);
    res.json({ success: true, data: { room: updated } });
  } catch (err) {
    next(err);
  }
};

exports.getPlatformStats = async (req, res, next) => {
  try {
    const stats = await AnalyticsService.getPlatformStats();
    res.json({ success: true, data: { stats } });
  } catch (err) {
    next(err);
  }
};

exports.createProblem = async (req, res, next) => {
  try {
    const problem = await Problem.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, data: { problem } });
  } catch (err) {
    next(err);
  }
};

exports.deleteProblem = async (req, res, next) => {
  try {
    const deleted = await Problem.delete(req.params.id);
    if (!deleted) throw new AppError('Problem not found', 404);
    res.json({ success: true, message: 'Problem deleted' });
  } catch (err) {
    next(err);
  }
};
