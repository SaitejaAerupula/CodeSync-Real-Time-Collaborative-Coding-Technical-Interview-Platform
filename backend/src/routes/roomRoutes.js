const express = require('express');
const roomController = require('../controllers/roomController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const validators = require('../validators');

const router = express.Router();

router.use(authenticate);

router.post('/', validators.createRoom, validate, roomController.createRoom);
router.get('/my', roomController.getMyRooms);
router.post('/:roomCode/join', validators.roomCode, validate, roomController.joinRoom);
router.get('/:roomCode', validators.roomCode, validate, roomController.getRoom);
router.post('/:roomCode/close', validators.roomCode, validate, roomController.closeRoom);
router.post('/:roomCode/run', validators.roomCode, validators.runCode, validate, roomController.runCode);
router.post('/:roomCode/report', validators.roomCode, validators.submitReport, validate, roomController.submitReport);
router.get('/:roomCode/recording', validators.roomCode, validate, roomController.getRecording);
router.get('/:roomCode/replay', validators.roomCode, validate, roomController.getReplay);
router.post('/:roomCode/submit-tests', validators.roomCode, validators.runCode, validate, roomController.submitTests);

module.exports = router;
