const express = require('express');
const controller = require('../controllers/dashboard.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.get('/proprietaire', authenticate, authorize('proprietaire'), controller.ownerDashboard);
router.get('/locataire', authenticate, authorize('locataire'), controller.tenantDashboard);

module.exports = router;
