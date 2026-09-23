const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const { listTenants } = require('../controllers/user.controller');

const router = express.Router();
router.get('/locataires', authenticate, authorize('proprietaire'), listTenants);

module.exports = router;
