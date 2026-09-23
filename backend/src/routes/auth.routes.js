const express = require('express');
const { z } = require('zod');
const controller = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();
const registerSchema = z.object({
  email: z.string().email('Adresse e-mail invalide.'),
  password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères.').max(128),
  fullName: z.string().min(2).max(120),
  role: z.enum(['proprietaire', 'locataire']),
});
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

router.post('/register', validate(registerSchema), controller.register);
router.post('/login', validate(loginSchema), controller.login);
router.get('/me', authenticate, controller.me);

module.exports = router;
