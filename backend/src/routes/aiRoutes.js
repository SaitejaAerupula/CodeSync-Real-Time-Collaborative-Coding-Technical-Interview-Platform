const express = require('express');
const aiController = require('../controllers/aiController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { body } = require('express-validator');

const router = express.Router();

router.use(authenticate);

router.post(
  '/questions',
  [
    body('category').optional().isIn(['arrays', 'strings', 'linked_lists', 'trees', 'graphs', 'dynamic_programming']),
    body('difficulty').optional().isIn(['easy', 'medium', 'hard']),
    body('count').optional().isInt({ min: 1, max: 10 }),
  ],
  validate,
  aiController.generateQuestions
);

router.post(
  '/analyze',
  [
    body('code').notEmpty(),
    body('language').optional().isIn(['javascript', 'python', 'java']),
  ],
  validate,
  aiController.analyzeSolution
);

router.post(
  '/feedback',
  [
    body('code').notEmpty(),
    body('language').optional().isIn(['javascript', 'python', 'java']),
  ],
  validate,
  aiController.getFeedback
);

router.get('/problems/:problemId/tests', aiController.getVisibleTests);

module.exports = router;
