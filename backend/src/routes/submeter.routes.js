const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/submeter.controller');
const readingController = require('../controllers/reading.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, validateParams } = require('../middleware/validate');

const router = express.Router();
const idSchema = z.object({ id: z.string().uuid() });
const createSchema = z.object({
  concessionId: z.string().uuid(),
  locataireId: z.string().uuid(),
  numeroCompteur: z.string().min(2).max(80),
  nomIdentifiant: z.string().min(2).max(120),
});
const updateSchema = createSchema.partial().refine((value) => Object.keys(value).length > 0, 'Au moins un champ est requis.');

router.use(authenticate);
router.get('/', controller.listSubmeters);
router.get('/:id', validateParams(idSchema), controller.getSubmeter);
router.get('/:id/historique', validateParams(idSchema), readingController.getHistory);
router.post('/', authorize('proprietaire'), validate(createSchema), controller.createSubmeter);
router.patch('/:id', authorize('proprietaire'), validateParams(idSchema), validate(updateSchema), controller.updateSubmeter);
router.delete('/:id', authorize('proprietaire'), validateParams(idSchema), controller.deleteSubmeter);

module.exports = router;
