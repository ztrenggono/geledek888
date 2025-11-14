const formatDecimal = (value) => {
  if (
    value &&
    typeof value === "object" &&
    typeof value.toNumber === "function"
  ) {
    return value.toNumber();
  }
  return value;
};

const sanitizeUser = (user) => {
  if (!user) return null;
  const { passwordHash, twoFactorSecret, balance, ...rest } = user;
  return { ...rest, balance: formatDecimal(balance) };
};

const serializeTransaction = (transaction) => ({
  ...transaction,
  amount: formatDecimal(transaction.amount),
  balanceBefore: formatDecimal(transaction.balanceBefore),
  balanceAfter: formatDecimal(transaction.balanceAfter),
});

const serializeSlotGame = (game) => ({
  ...game,
  rtpPercentage: formatDecimal(game.rtpPercentage),
  minBet: formatDecimal(game.minBet),
  maxBet: formatDecimal(game.maxBet),
  jackpotAmount: formatDecimal(game.jackpotAmount),
});

const serializeLotteryDraw = (draw) => ({
  ...draw,
  ticketPrice: formatDecimal(draw.ticketPrice),
  jackpotAmount: formatDecimal(draw.jackpotAmount),
  totalPrizePool: formatDecimal(draw.totalPrizePool),
});

const serializeFinanceRequest = (request) => ({
  ...request,
  amount: formatDecimal(request.amount),
  thresholdAmount: formatDecimal(request.thresholdAmount),
});

const serializeJackpotPool = (pool) => ({
  ...pool,
  currentAmount: formatDecimal(pool.currentAmount),
  baseAmount: formatDecimal(pool.baseAmount),
  capAmount: formatDecimal(pool.capAmount),
});

module.exports = {
  sanitizeUser,
  serializeTransaction,
  serializeSlotGame,
  serializeLotteryDraw,
  serializeFinanceRequest,
  serializeJackpotPool,
  formatDecimal,
};
