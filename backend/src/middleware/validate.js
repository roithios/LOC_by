const { AppError } = require('./errors');

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new AppError(400, 'Données de requête invalides.', result.error.flatten()));
    }
    req.validatedBody = result.data;
    return next();
  };
}

function validateParams(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) return next(new AppError(400, 'Paramètres d’URL invalides.', result.error.flatten()));
    req.params = result.data;
    return next();
  };
}

module.exports = { validate, validateParams };
