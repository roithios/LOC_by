const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/concession.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, validateParams } = require('../middleware/validate');

const router = express.Router();
const idSchema = z.object({ id: z.string().uuid() });
const createSchema = z.object({
  nom: z.string().min(2).max(120),
  adresse: z.string().min(3).max(255),
  prixKwh: z.coerce.number().positive().max(1_000_000),
});
const updateSchema = createSchema.partial().refine((value) => Object.keys(value).length > 0, 'Au moins un champ est requis.');

router.use(authenticate, authorize('proprietaire'));
router.get('/', controller.listConcessions);
router.post('/', validate(createSchema), controller.createConcession);
router.get('/:id', validateParams(idSchema), controller.getConcession);
router.patch('/:id', validateParams(idSchema), validate(updateSchema), controller.updateConcession);
router.delete('/:id', validateParams(idSchema), controller.deleteConcession);

module.exports = router;
