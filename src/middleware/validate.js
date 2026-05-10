// src/middleware/validate.js
const { validationResult } = require("express-validator");

/**
 * Runs express-validator checks and returns a 422 if any fail.
 * Place after your validation chain in the route array.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg);
    return res.status(422).json({
      success: false,
      message: "Validation failed",
      errors: messages,
    });
  }
  next();
};

module.exports = validate;
