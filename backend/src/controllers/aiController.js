const aiInterviewService = require('../services/aiInterviewService');
const testRunnerService = require('../services/testRunnerService');
const Problem = require('../models/Problem');
const AppError = require('../utils/AppError');

exports.generateQuestions = async (req, res, next) => {
  try {
    const { category, difficulty, count } = req.body;
    const result = aiInterviewService.generateQuestions({ category, difficulty, count: count || 3 });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

exports.analyzeSolution = async (req, res, next) => {
  try {
    const { code, language, problemId, problemTitle } = req.body;
    if (!code) throw new AppError('Code is required', 400);

    let title = problemTitle;
    if (problemId) {
      const problem = await Problem.findById(problemId);
      if (problem) title = problem.title;
    }

    const analysis = aiInterviewService.analyzeSolution({ code, language, problemTitle: title });
    res.json({ success: true, data: { analysis } });
  } catch (err) {
    next(err);
  }
};

exports.getFeedback = async (req, res, next) => {
  try {
    const { code, language, problemId, customTests, includeHidden } = req.body;
    if (!code) throw new AppError('Code is required', 400);

    let problem = null;
    if (problemId) {
      problem = await Problem.findById(problemId);
    }

    const testCases = problem?.test_cases || [];
    const testResults = await testRunnerService.runTestSuite(
      code,
      language || 'javascript',
      testCases,
      { includeHidden: !!includeHidden, customTests: customTests || [] }
    );

    const analysis = aiInterviewService.analyzeSolution({
      code,
      language,
      problemTitle: problem?.title,
    });

    const result = aiInterviewService.generateFeedback({ code, language, testResults, analysis });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

exports.getVisibleTests = async (req, res, next) => {
  try {
    const problem = await Problem.findById(req.params.problemId);
    if (!problem) throw new AppError('Problem not found', 404);

    const visible = testRunnerService.getVisibleTestCases(problem.test_cases);
    res.json({ success: true, data: { testCases: visible } });
  } catch (err) {
    next(err);
  }
};
