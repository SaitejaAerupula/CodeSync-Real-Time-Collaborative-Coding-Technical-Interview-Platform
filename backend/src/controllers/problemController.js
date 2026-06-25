const Problem = require('../models/Problem');
const AppError = require('../utils/AppError');

exports.createProblem = async (req, res, next) => {
  try {
    const problem = await Problem.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, data: { problem } });
  } catch (err) {
    next(err);
  }
};

exports.getProblems = async (req, res, next) => {
  try {
    const { page, limit, difficulty, category, search } = req.query;
    const result = await Problem.findAll({
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 10,
      difficulty,
      category,
      search,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

exports.getProblem = async (req, res, next) => {
  try {
    const problem = await Problem.findById(req.params.id);
    if (!problem) throw new AppError('Problem not found', 404);
    res.json({ success: true, data: { problem } });
  } catch (err) {
    next(err);
  }
};

exports.updateProblem = async (req, res, next) => {
  try {
    const problem = await Problem.update(req.params.id, req.body);
    if (!problem) throw new AppError('Problem not found', 404);
    res.json({ success: true, data: { problem } });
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
