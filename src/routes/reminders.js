const express = require('express');
const router = express.Router();
const reminderController = require('../controllers/reminderController');

router.post('/', reminderController.createReminder);
router.get('/', reminderController.getReminders);
router.get('/check-pending', reminderController.checkPendingProvinces);
router.post('/batch-send', reminderController.batchSendReminders);
router.post('/:id/confirm', reminderController.confirmReminder);

module.exports = router;
