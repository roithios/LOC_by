class AppError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

function notFound(req, res) {
  res.status(404).json({ message: `Route introuvable : ${req.method} ${req.originalUrl}` });
}

function errorHandler(error, req, res, next) { // eslint-disable-line no-unused-vars
  if (error.code === '23505') {
    return res.status(409).json({ message: 'Cette valeur existe déjà.', field: error.constraint });
  }
  if (error.code === '23503') {
    return res.status(409).json({ message: 'Cette ressource est encore référencée et ne peut pas être supprimée.' });
  }
  if (error.name === 'MulterError') {
    return res.status(400).json({ message: `Téléversement invalide : ${error.message}` });
  }
  const status = error.statusCode || 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({
    message: status >= 500 ? 'Une erreur interne est survenue.' : error.message,
    ...(error.details ? { details: error.details } : {}),
  });
}

module.exports = { AppError, notFound, errorHandler };
