const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/invoice.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, validateParams } = require('../middleware/validate');

const router = express.Router();
router.patch('/:id/statut', authenticate, authorize('proprietaire'),
  validateParams(z.object({ id: z.string().uuid() })),
  validate(z.object({ statut: z.enum(['en_attente', 'paye']) })),
  controller.updateInvoiceStatus);

module.exports = router;
