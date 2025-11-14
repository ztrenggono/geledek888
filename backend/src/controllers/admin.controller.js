const asyncHandler = require("../utils/asyncHandler");
const { Joi, validate } = require("../utils/validator");
const adminService = require("../services/admin.service");

const statusSchema = Joi.object({
  status: Joi.string().valid("active", "suspended", "banned").required(),
  reason: Joi.string().allow(null, "").default(""),
});
const adjustSchema = Joi.object({
  amount: Joi.number().precision(2).required(),
  reason: Joi.string().allow(null, ""),
});
const slotSchema = Joi.object({
  name: Joi.string().required(),
  slug: Joi.string().required(),
  description: Joi.string().allow(null, ""),
  theme: Joi.string().allow(null, ""),
  rtpPercentage: Joi.number().precision(2).required(),
  minBet: Joi.number().precision(2).required(),
  maxBet: Joi.number().precision(2).required(),
  currency: Joi.string().length(3).uppercase().default("USD"),
  reels: Joi.number().integer().min(3).max(7).default(5),
  paylines: Joi.number().integer().min(5).max(50).default(20),
  symbols: Joi.array()
    .items(
      Joi.object({
        key: Joi.string().required(),
        label: Joi.string().required(),
        multiplier: Joi.number().required(),
        weight: Joi.number().optional(),
      }),
    )
    .optional(),
  imageUrl: Joi.string().uri().allow(null, "").optional(),
  jackpotAmount: Joi.number().precision(2).default(0),
});

const lotterySchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().allow(null, ""),
  ticketPrice: Joi.number().precision(2).required(),
  jackpotAmount: Joi.number().precision(2).required(),
  numberRangeMin: Joi.number().integer().required(),
  numberRangeMax: Joi.number().integer().required(),
  numbersToPick: Joi.number().integer().required(),
  drawDate: Joi.date().required(),
  status: Joi.string().valid("upcoming", "open", "closed").default("upcoming"),
});

const approveSchema = Joi.object({ referenceId: Joi.string().allow(null, "") });
const rejectSchema = Joi.object({ reason: Joi.string().allow(null, "") });

const listUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, search } = req.query;
  const data = await adminService.listUsers({
    page: Number(page),
    limit: Number(limit),
    status,
    search,
  });
  res.json(data);
});

const getUser = asyncHandler(async (req, res) => {
  const user = await adminService.getUser(Number(req.params.id));
  res.json(user);
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const payload = validate(statusSchema, req.body);
  const user = await adminService.updateUserStatus(
    req.user.id,
    Number(req.params.id),
    payload,
  );
  res.json(user);
});

const adjustBalance = asyncHandler(async (req, res) => {
  const payload = validate(adjustSchema, req.body);
  const result = await adminService.adjustUserBalance(
    req.user.id,
    Number(req.params.id),
    payload,
  );
  res.json(result);
});

const userActivity = asyncHandler(async (req, res) => {
  const activity = await adminService.getUserActivity(Number(req.params.id));
  res.json(activity);
});

const createSlot = asyncHandler(async (req, res) => {
  const payload = validate(slotSchema, req.body);
  const slot = await adminService.createSlotGame(req.user.id, payload);
  res.status(201).json(slot);
});

const updateSlot = asyncHandler(async (req, res) => {
  const payload = validate(slotSchema, req.body);
  const slot = await adminService.updateSlotGame(
    req.user.id,
    Number(req.params.id),
    payload,
  );
  res.json(slot);
});

const deleteSlot = asyncHandler(async (req, res) => {
  await adminService.deleteSlotGame(req.user.id, Number(req.params.id));
  res.status(204).send();
});

const toggleSlot = asyncHandler(async (req, res) => {
  const { isActive } = validate(
    Joi.object({ isActive: Joi.boolean().required() }),
    req.body,
  );
  const slot = await adminService.toggleSlotGame(
    req.user.id,
    Number(req.params.id),
    isActive,
  );
  res.json(slot);
});

const createDraw = asyncHandler(async (req, res) => {
  const payload = validate(lotterySchema, req.body);
  const draw = await adminService.createLotteryDraw(req.user.id, payload);
  res.status(201).json(draw);
});

const updateDraw = asyncHandler(async (req, res) => {
  const payload = validate(lotterySchema, req.body);
  const draw = await adminService.updateLotteryDraw(
    req.user.id,
    Number(req.params.id),
    payload,
  );
  res.json(draw);
});

const executeDraw = asyncHandler(async (req, res) => {
  const result = await adminService.executeLotteryDraw(
    req.user.id,
    Number(req.params.id),
  );
  res.json(result);
});

const publishDraw = asyncHandler(async (req, res) => {
  const result = await adminService.publishLotteryDraw(
    req.user.id,
    Number(req.params.id),
  );
  res.json(result);
});

const listWithdrawals = asyncHandler(async (req, res) => {
  const items = await adminService.listWithdrawals(req.query.status);
  res.json(items);
});

const approveWithdrawal = asyncHandler(async (req, res) => {
  const payload = validate(approveSchema, req.body);
  const result = await adminService.approveWithdrawal(
    req.user.id,
    Number(req.params.id),
    payload.referenceId,
  );
  res.json(result);
});

const rejectWithdrawal = asyncHandler(async (req, res) => {
  const payload = validate(rejectSchema, req.body);
  await adminService.rejectWithdrawal(
    req.user.id,
    Number(req.params.id),
    payload.reason,
  );
  res.status(204).send();
});

const listDeposits = asyncHandler(async (req, res) => {
  const deposits = await adminService.listDeposits(req.query.status);
  res.json(deposits);
});

const approveDeposit = asyncHandler(async (req, res) => {
  const payload = validate(approveSchema, req.body);
  const result = await adminService.approveDeposit(
    req.user.id,
    Number(req.params.id),
    payload.referenceId,
  );
  res.json(result);
});

const rejectDeposit = asyncHandler(async (req, res) => {
  const payload = validate(rejectSchema, req.body);
  const result = await adminService.rejectDeposit(
    req.user.id,
    Number(req.params.id),
    payload.reason,
  );
  res.json(result);
});

const financialReport = asyncHandler(async (_req, res) => {
  const report = await adminService.financialReport();
  res.json(report);
});

const analyticsOverview = asyncHandler(async (_req, res) => {
  const overview = await adminService.analyticsOverview();
  res.json(overview);
});

const revenueAnalytics = asyncHandler(async (_req, res) => {
  const data = await adminService.revenueAnalytics();
  res.json(data);
});

const userAnalytics = asyncHandler(async (_req, res) => {
  const data = await adminService.userAnalytics();
  res.json(data);
});

const gameAnalytics = asyncHandler(async (_req, res) => {
  const data = await adminService.gameAnalytics();
  res.json(data);
});

module.exports = {
  listUsers,
  getUser,
  updateUserStatus,
  adjustBalance,
  userActivity,
  createSlot,
  updateSlot,
  deleteSlot,
  toggleSlot,
  createDraw,
  updateDraw,
  executeDraw,
  publishDraw,
  listWithdrawals,
  approveWithdrawal,
  rejectWithdrawal,
  listDeposits,
  approveDeposit,
  rejectDeposit,
  financialReport,
  analyticsOverview,
  revenueAnalytics,
  userAnalytics,
  gameAnalytics,
};
