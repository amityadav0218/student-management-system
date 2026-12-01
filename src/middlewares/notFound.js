const { NotFoundError } = require('../utils/errors');

function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Endpoint not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFoundHandler;
