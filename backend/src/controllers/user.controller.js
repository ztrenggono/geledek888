const asyncHandler = require('../utils/asyncHandler');
const { Joi, validate } = require('../utils/validator');
const userService = require('../services/user.service');
const authService = require('../services/auth.service');

const profileSchema = Joi.object({
  fullName: Joi.string().max(100).allow(null, ''),
  phoneNumber: Joi.string().max(20).allow(null, '')
});

const twoFactorSchema = Joi.object({ code: Joi.string().length(6).pattern(/^[0-9]+$/).required() });

const getProfile = asyncHandler(async (req, res) => {
  const profile = await userService.getProfile(req.user.id);
  res.json(profile);
});

const updateProfile = asyncHandler(async (req, res) => {
  const payload = validate(profileSchema, req.body);
  const profile = await userService.updateProfile(req.user.id, payload);
  res.json(profile);
});

const getBalance = asyncHandler(async (req, res) => {
  const balance = await userService.getBalance(req.user.id);
  res.json(balance);
});

const getTransactions = asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  const history = await userService.getTransactions(req.user.id, page, limit);
  res.json(history);
});

const enableTwoFactor = asyncHandler(async (req, res) => {
  const result = await authService.enableTwoFactor(req.user.id);
  res.json(result);
});

const verifyTwoFactor = asyncHandler(async (req, res) => {
  const payload = validate(twoFactorSchema, req.body);
  await authService.confirmTwoFactor(req.user.id, payload.code);
  res.status(204).send();
});

module.exports = {
  getProfile,
  updateProfile,
  getBalance,
  getTransactions,
  enableTwoFactor,
  verifyTwoFactor
};
