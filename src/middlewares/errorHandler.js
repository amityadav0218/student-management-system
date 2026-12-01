const { AppError, translateDatabaseError } = require('../utils/errors');

function errorHandler(err, req, res, _next) {
  const mappedDbError = translateDatabaseError(err);
  const resolvedError = mappedDbError || err;

  if (resolvedError instanceof AppError) {
    return res.status(resolvedError.statusCode).json({
      success: false,
      error: {
        code: resolvedError.code,
        message: resolvedError.message,
        ...(resolvedError.fieldErrors ? { fieldErrors: resolvedError.fieldErrors } : {}),
      },
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body.',
      },
    });
  }

  console.error('[Unhandled Error]', err);

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected server error occurred.',
    },
  });
}

module.exports = errorHandler;
