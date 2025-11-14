const asyncHandler = require('../utils/asyncHandler');
const { Joi, validate } = require('../utils/validator');
const slotService = require('../services/slot.service');

const betSchema = Joi.object({ betAmount: Joi.number().positive().required() });

const listGames = asyncHandler(async (_req, res) => {
  const games = await slotService.getActiveGames();
  res.json(games);
});

const getGame = asyncHandler(async (req, res) => {
  const game = await slotService.getGameById(Number(req.params.id));
  res.json(game);
});

const spin = asyncHandler(async (req, res) => {
  const payload = validate(betSchema, req.body);
  const result = await slotService.spinSlot(req.user.id, Number(req.params.id), payload.betAmount);
  res.json(result);
});

const history = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit || 20);
  const items = await slotService.getPlayerHistory(req.user.id, limit);
  res.json(items);
});

const leaderboard = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit || 10);
  const items = await slotService.getLeaderboard(Number(req.params.id), limit);
  res.json(items);
});

module.exports = {
  listGames,
  getGame,
  spin,
  history,
  leaderboard
};
