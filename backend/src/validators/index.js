const { body, param, query } = require('express-validator');

exports.register = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['candidate', 'interviewer']).withMessage('Invalid role'),
];

exports.login = [
  body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
];

exports.updateProfile = [
  body('name').optional().trim().notEmpty().isLength({ max: 100 }),
  body('email').optional().trim().isEmail().normalizeEmail(),
];

exports.createRoom = [
  body('title').optional().trim().isLength({ max: 255 }),
  body('problemId').optional().isInt(),
  body('scheduledAt').optional().isISO8601(),
];

exports.runCode = [
  body('code').notEmpty().withMessage('Code is required'),
  body('language').isIn(['javascript', 'python', 'java']).withMessage('Invalid language'),
];

exports.submitReport = [
  body('score').isFloat({ min: 0, max: 10 }).withMessage('Score must be 0-10'),
  body('feedback').optional().trim(),
  body('privateNotes').optional().trim(),
  body('candidateId').isInt().withMessage('Candidate ID is required'),
];

exports.createProblem = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('difficulty').isIn(['easy', 'medium', 'hard']),
  body('category').isIn(['arrays', 'strings', 'linked_lists', 'trees', 'graphs', 'dynamic_programming']),
];

exports.problemQuery = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('difficulty').optional().isIn(['easy', 'medium', 'hard']),
  query('category').optional().isIn(['arrays', 'strings', 'linked_lists', 'trees', 'graphs', 'dynamic_programming']),
];

exports.roomCode = [
  param('roomCode').trim().notEmpty().withMessage('Room code is required'),
];
