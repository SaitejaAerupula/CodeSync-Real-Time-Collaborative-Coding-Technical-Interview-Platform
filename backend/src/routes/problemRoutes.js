const express = require('express');
const problemController = require('../controllers/problemController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const validators = require('../validators');

const router = express.Router();

router.get('/', validators.problemQuery, validate, problemController.getProblems);
router.get('/:id', problemController.getProblem);

router.post('/', authenticate, validators.createProblem, validate, problemController.createProblem);
router.put('/:id', authenticate, validators.createProblem, validate, problemController.updateProblem);
router.delete('/:id', authenticate, problemController.deleteProblem);

module.exports = router;
