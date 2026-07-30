const { validationResult } = require('express-validator');

/**
 * Runs after an array of express-validator checks. If any failed,
 * responds with a 422 and a flat list of field-level messages instead
 * of letting a bad request reach the controller/database layer.
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  const formatted = errors.array().map((e) => ({
    field: e.path,
    message: e.msg,
  }));

  return res.status(422).json({
    success: false,
    message: 'Validation failed',
    errors: formatted,
  });
}

module.exports = validate;
