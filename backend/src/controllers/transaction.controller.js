const asyncHandler = require('../utils/asyncHandler');
const { Joi, validate } = require('../utils/validator');
const transactionService = require('../services/transaction.service');

const depositSchema = Joi.object({
  amount: Joi.number().positive().required(),
  method: Joi.string().required(),
  referenceId: Joi.string().allow(null, '')
});

const withdrawSchema = Joi.object({
  amount: Joi.number().positive().required(),
  method: Joi.string().required(),
  notes: Joi.string().allow(null, '')
});

const deposit = asyncHandler(async (req, res) => {
  const payload = validate(depositSchema, req.body);
  const transaction = await transactionService.deposit(req.user.id, payload);
  res.status(201).json(transaction);
});

const withdraw = asyncHandler(async (req, res) => {
  const payload = validate(withdrawSchema, req.body);
  const result = await transactionService.createWithdrawalRequest(req.user.id, payload);
  res.status(201).json(result);
});

const history = asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  const result = await transactionService.listTransactions(req.user.id, page, limit);
  res.json(result);
});

const getTransaction = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const transaction = await transactionService.getTransactionById(req.user.id, Number(id));
  res.json(transaction);
});

module.exports = {
  deposit,
  withdraw,
  history,
  getTransaction
};
