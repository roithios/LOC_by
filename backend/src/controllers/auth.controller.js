const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const env = require('../config/env');
const { AppError } = require('../middleware/errors');

function createToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role, fullName: user.full_name }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
    createdAt: user.created_at,
  };
}

async function register(req, res) {
  const { email, password, fullName, role } = req.validatedBody;
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, 12);
  const { rows } = await pool.query(
    `INSERT INTO users (email, password_hash, full_name, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, email, full_name, role, created_at`,
    [normalizedEmail, passwordHash, fullName.trim(), role],
  );
  const user = rows[0];
  res.status(201).json({ user: publicUser(user), token: createToken(user) });
}

async function login(req, res) {
  const { email, password } = req.validatedBody;
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new AppError(401, 'Adresse e-mail ou mot de passe incorrect.');
  }
  res.json({ user: publicUser(user), token: createToken(user) });
}

async function me(req, res) {
  const { rows } = await pool.query(
    'SELECT id, email, full_name, role, created_at FROM users WHERE id = $1',
    [req.user.id],
  );
  if (!rows[0]) throw new AppError(401, 'Utilisateur introuvable.');
  res.json({ user: publicUser(rows[0]) });
}

module.exports = { register, login, me };
