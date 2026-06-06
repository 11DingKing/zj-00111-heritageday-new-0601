const express = require('express');
const router = express.Router();
const supervisionController = require('../controllers/supervisionController');

router.get('/province-progress', supervisionController.getProvinceProgress);
router.post('/generate', supervisionController.generateSupervisionList);
router.get('/', supervisionController.getSupervisionList);
router.get('/records', supervisionController.getSupervisionRecords);
router.get('/refresh-all', supervisionController.refreshAllSupervisions);
router.get('/:id', supervisionController.getSupervisionById);
router.post('/:id/records', supervisionController.addSupervisionRecord);
router.put('/:id', supervisionController.updateSupervision);
router.post('/:id/refresh', supervisionController.refreshSupervisionProgress);
router.put('/records/:id/followup', supervisionController.updateFollowUpStatus);
router.delete('/:id', supervisionController.deleteSupervision);

module.exports = router;
