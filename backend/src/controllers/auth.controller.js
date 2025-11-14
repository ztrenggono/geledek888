const authService = require('../services/auth.service');
const asyncHandler = require('../utils/asyncHandler');
const { Joi, validate } = require('../utils/validator');

const registerSchema = Joi.object({
  username: Joi.string().alphanum().min(4).max(20).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  fullName: Joi.string().max(100).allow(null, '')
});

const loginSchema = Joi.object({
  identifier: Joi.string().required(),
  password: Joi.string().required(),
  twoFactorCode: Joi.string().length(6).pattern(/^[0-9]+$/).optional()
});

const refreshSchema = Joi.object({ refreshToken: Joi.string().required() });
const emailSchema = Joi.object({ email: Joi.string().email().required() });
const resetSchema = Joi.object({ token: Joi.string().required(), password: Joi.string().min(8).required() });
const verifySchema = Joi.object({ token: Joi.string().required() });

const register = asyncHandler(async (req, res) => {
  const payload = validate(registerSchema, req.body);
  const result = await authService.register(payload);
  res.status(201).json(result);
});

const login = asyncHandler(async (req, res) => {
  const payload = validate(loginSchema, req.body);
  const result = await authService.login(payload);
  res.json(result);
});

const refreshToken = asyncHandler(async (req, res) => {
  const { refreshToken: token } = validate(refreshSchema, req.body);
  const result = await authService.refreshSession(token);
  res.json(result);
});

const logout = asyncHandler(async (req, res) => {
  const { refreshToken: token } = validate(refreshSchema, req.body);
  await authService.logout(token);
  res.status(204).send();
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = validate(emailSchema, req.body);
  const result = await authService.requestPasswordReset(email);
  res.json(result);
});

const resetPassword = asyncHandler(async (req, res) => {
  const payload = validate(resetSchema, req.body);
  await authService.resetPassword(payload);
  res.status(204).send();
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = validate(verifySchema, req.body);
  await authService.verifyEmail(token);
  res.status(204).send();
});

module.exports = {
  register,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
  verifyEmail
};
