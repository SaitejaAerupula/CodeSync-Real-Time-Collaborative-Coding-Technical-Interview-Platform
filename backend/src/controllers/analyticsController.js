const AnalyticsService = require('../services/analyticsService');
const InterviewReport = require('../models/InterviewReport');
const CodeExecution = require('../models/CodeExecution');

exports.getMyAnalytics = async (req, res, next) => {
  try {
    let stats;
    if (req.user.role === 'interviewer') {
      stats = await AnalyticsService.getInterviewerStats(req.user.id);
    } else {
      stats = await AnalyticsService.getCandidateStats(req.user.id);
    }
    res.json({ success: true, data: { stats } });
  } catch (err) {
    next(err);
  }
};

exports.getPerformanceHistory = async (req, res, next) => {
  try {
    const reports = await InterviewReport.getByCandidate(req.user.id, {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10,
    });
    res.json({ success: true, data: reports });
  } catch (err) {
    next(err);
  }
};

exports.getExecutionHistory = async (req, res, next) => {
  try {
    const executions = await CodeExecution.getByUser(req.user.id, {
      limit: parseInt(req.query.limit) || 50,
    });
    res.json({ success: true, data: { executions } });
  } catch (err) {
    next(err);
  }
};
