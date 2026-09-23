const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('./errors');

function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(new AppError(401, 'Jeton d’authentification manquant.'));
  try {
    req.user = jwt.verify(header.slice(7), env.jwtSecret);
    return next();
  } catch {
    return next(new AppError(401, 'Jeton d’authentification invalide ou expiré.'));
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'Accès non autorisé pour ce rôle.'));
    return next();
  };
}

module.exports = { authenticate, authorize };
