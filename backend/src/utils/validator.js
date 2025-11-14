const Joi = require('joi');
const { badRequest } = require('./errors');

const validate = (schema, payload) => {
  const { value, error } = schema.validate(payload, {
    abortEarly: false,
    stripUnknown: true
  });
  if (error) {
    throw badRequest('Validation failed', error.details.map((detail) => detail.message));
  }
  return value;
};

module.exports = {
  Joi,
  validate
};
