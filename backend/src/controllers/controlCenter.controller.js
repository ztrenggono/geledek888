const asyncHandler = require("../utils/asyncHandler");
const { Joi, validate } = require("../utils/validator");
const controlCenterService = require("../services/controlCenter.service");

const financeDecisionSchema = Joi.object({
  decision: Joi.string().valid("approve", "reject").required(),
  note: Joi.string().allow(null, ""),
  referenceId: Joi.string().allow(null, ""),
  type: Joi.string().valid("deposit", "withdrawal").required(),
});

const jackpotSchema = Joi.object({
  id: Joi.number().optional(),
  name: Joi.string().required(),
  scope: Joi.string().valid("per_slot", "global").default("per_slot"),
  slotGameId: Joi.number().allow(null),
  baseAmount: Joi.number().precision(2).required(),
  currentAmount: Joi.number().precision(2).optional(),
  capAmount: Joi.number().precision(2).allow(null),
  incrementRule: Joi.object().unknown(true).allow(null),
});

const resetSchema = Joi.object({
  amount: Joi.number().precision(2).allow(null),
});

const getSnapshot = asyncHandler(async (_req, res) => {
  const snapshot = await controlCenterService.getSnapshot();
  res.json(snapshot);
});

const getFinance = asyncHandler(async (_req, res) => {
  const queues = await controlCenterService.getFinanceQueues();
  res.json(queues);
});

const decideFinance = asyncHandler(async (req, res) => {
  const payload = validate(financeDecisionSchema, req.body);
  const result = await controlCenterService.reviewFinanceRequest(
    req.user.id,
    Number(req.params.id),
    {
      decision: payload.decision,
      note: payload.note,
      referenceId: payload.referenceId,
      expectedType: payload.type,
    },
  );
  res.json(result);
});

const upsertJackpot = asyncHandler(async (req, res) => {
  const payload = validate(jackpotSchema, req.body);
  const jackpot = await controlCenterService.saveJackpot(req.user.id, payload);
  res.json(jackpot);
});

const resetJackpot = asyncHandler(async (req, res) => {
  const payload = validate(resetSchema, req.body);
  const jackpot = await controlCenterService.resetJackpot(
    req.user.id,
    Number(req.params.id),
    payload.amount,
  );
  res.json(jackpot);
});

const listJackpots = asyncHandler(async (_req, res) => {
  const jackpots = await controlCenterService.listJackpots();
  res.json(jackpots);
});

module.exports = {
  getSnapshot,
  getFinance,
  decideFinance,
  listJackpots,
  upsertJackpot,
  resetJackpot,
};
