const express = require('express');
const router = express.Router();
const organizationController = require('../controllers/organizationController');

router.post('/', organizationController.register);
router.get('/', organizationController.getAll);
router.get('/provinces', organizationController.getProvinces);
router.get('/:id', organizationController.getById);
router.put('/:id', organizationController.update);
router.post('/:id/approve', organizationController.approve);
router.post('/:id/reject', organizationController.reject);

module.exports = router;
