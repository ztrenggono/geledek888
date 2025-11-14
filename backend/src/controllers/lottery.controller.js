const asyncHandler = require('../utils/asyncHandler');
const { Joi, validate } = require('../utils/validator');
const lotteryService = require('../services/lottery.service');

const purchaseSchema = Joi.object({
  selectedNumbers: Joi.array().items(Joi.number().integer()).optional()
});

const listDraws = asyncHandler(async (_req, res) => {
  const draws = await lotteryService.listActiveDraws();
  res.json(draws);
});

const getDraw = asyncHandler(async (req, res) => {
  const draw = await lotteryService.getDraw(Number(req.params.id));
  res.json(draw);
});

const purchaseTicket = asyncHandler(async (req, res) => {
  const payload = validate(purchaseSchema, req.body || {});
  const ticket = await lotteryService.purchaseTicket(req.user.id, Number(req.params.id), payload);
  res.status(201).json(ticket);
});

const myTickets = asyncHandler(async (req, res) => {
  const tickets = await lotteryService.getUserTickets(req.user.id);
  res.json(tickets);
});

const results = asyncHandler(async (_req, res) => {
  const draws = await lotteryService.listResults();
  res.json(draws);
});

const winners = asyncHandler(async (req, res) => {
  const items = await lotteryService.getWinners(Number(req.params.id));
  res.json(items);
});

module.exports = {
  listDraws,
  getDraw,
  purchaseTicket,
  myTickets,
  results,
  winners
};
