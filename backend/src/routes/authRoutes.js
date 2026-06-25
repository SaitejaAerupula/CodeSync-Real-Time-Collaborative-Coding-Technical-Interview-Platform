const express = require('express');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const validators = require('../validators');

const router = express.Router();

router.post('/register', validators.register, validate, authController.register);
router.post('/login', validators.login, validate, authController.login);
router.post('/logout', authenticate, authController.logout);
router.get('/profile', authenticate, authController.getProfile);
router.put('/profile', authenticate, validators.updateProfile, validate, authController.updateProfile);

module.exports = router;
