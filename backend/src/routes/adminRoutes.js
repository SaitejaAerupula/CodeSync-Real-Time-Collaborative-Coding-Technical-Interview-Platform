const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const validators = require('../validators');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/stats', adminController.getPlatformStats);
router.get('/users', adminController.getUsers);
router.put('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);
router.get('/rooms', adminController.getRooms);
router.patch('/rooms/:id', adminController.moderateRoom);
router.post('/problems', validators.createProblem, validate, adminController.createProblem);
router.delete('/problems/:id', adminController.deleteProblem);

module.exports = router;
