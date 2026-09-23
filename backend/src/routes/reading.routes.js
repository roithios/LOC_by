const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/reading.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { uploadReadingPhoto } = require('../services/storage.service');

const router = express.Router();
const createSchema = z.object({
  sousCompteurId: z.string().uuid(),
  indexValeur: z.coerce.number().min(0).max(999_999_999),
  dateReleve: z.string().datetime({ offset: true }).optional(),
});

router.post('/', authenticate, authorize('proprietaire'), uploadReadingPhoto, validate(createSchema), controller.createReading);

module.exports = router;
