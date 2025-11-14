const { Prisma } = require("@prisma/client");
const prisma = require("../lib/prisma");
const { getIO } = require("../lib/socket");
const { serializeSlotGame, formatDecimal } = require("../utils/serializers");
const { notFound, badRequest } = require("../utils/errors");

const fallbackSymbols = [
  { key: "wild", label: "Wild", multiplier: 10, weight: 1 },
  { key: "seven", label: "Seven", multiplier: 6, weight: 2 },
  { key: "star", label: "Star", multiplier: 4, weight: 3 },
  { key: "fruit", label: "Fruit", multiplier: 2, weight: 5 },
];

const pickSymbol = (symbols) => {
  const totalWeight = symbols.reduce(
    (sum, symbol) => sum + (symbol.weight || 1),
    0,
  );
  let random = Math.random() * totalWeight;
  for (const symbol of symbols) {
    random -= symbol.weight || 1;
    if (random <= 0) {
      return symbol;
    }
  }
  return symbols[0];
};

const evaluateSpin = (symbols, reels, betValue) => {
  const configuration =
    Array.isArray(symbols) && symbols.length ? symbols : fallbackSymbols;
  const result = [];
  for (let i = 0; i < reels; i += 1) {
    result.push(pickSymbol(configuration).key);
  }
  const counts = result.reduce((acc, key) => {
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  let winDecimal = new Prisma.Decimal(0);
  let jackpot = false;
  configuration.forEach((symbol) => {
    const count = counts[symbol.key] || 0;
    if (count >= 3) {
      const multiplier = new Prisma.Decimal(symbol.multiplier || 1);
      const occurrences = new Prisma.Decimal(count - 2);
      winDecimal = winDecimal.add(multiplier.mul(betValue).mul(occurrences));
    }
    if (count === result.length && result.length >= 3) {
      jackpot = true;
      winDecimal = winDecimal.add(betValue.mul(symbol.multiplier || 1).mul(5));
    }
  });
  return { result, winDecimal, jackpot };
};

const getActiveGames = async () => {
  const games = await prisma.slotGame.findMany({
    where: { isActive: true, deletedAt: null },
    orderBy: { createdAt: "asc" },
  });
  return games.map(serializeSlotGame);
};

const getGameById = async (id) => {
  const game = await prisma.slotGame.findFirst({
    where: { id: Number(id), isActive: true, deletedAt: null },
  });
  if (!game) {
    throw notFound("Slot game not found");
  }
  return serializeSlotGame(game);
};

const spinSlot = async (userId, gameId, betAmount) => {
  const betDecimal = new Prisma.Decimal(betAmount);
  const game = await prisma.slotGame.findFirst({
    where: { id: gameId, isActive: true, deletedAt: null },
  });
  if (!game) {
    throw notFound("Slot game not available");
  }
  if (betDecimal.lessThan(game.minBet) || betDecimal.greaterThan(game.maxBet)) {
    throw badRequest("Bet amount outside allowed range");
  }
  const outcome = evaluateSpin(game.symbols, game.reels, betDecimal);
  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { balance: true },
    });
    if (!user || user.balance.lessThan(betDecimal)) {
      throw badRequest("Insufficient balance");
    }
    const balanceBefore = user.balance;
    let balanceAfter = balanceBefore.sub(betDecimal);
    await tx.transaction.create({
      data: {
        userId,
        type: "bet",
        amount: betDecimal,
        balanceBefore,
        balanceAfter,
        status: "completed",
        description: `Slot bet on ${game.name}`,
      },
    });
    if (outcome.winDecimal.greaterThan(0)) {
      balanceAfter = balanceAfter.add(outcome.winDecimal);
      await tx.transaction.create({
        data: {
          userId,
          type: "win",
          amount: outcome.winDecimal,
          balanceBefore: balanceBefore.sub(betDecimal),
          balanceAfter,
          status: "completed",
          description: `Slot win on ${game.name}`,
        },
      });
    }
    await tx.user.update({
      where: { id: userId },
      data: { balance: balanceAfter },
    });
    const record = await tx.slotGameRecord.create({
      data: {
        userId,
        slotGameId: gameId,
        betAmount: betDecimal,
        winAmount: outcome.winDecimal,
        result: outcome.result,
        balanceBefore,
        balanceAfter,
        isJackpot: outcome.jackpot,
      },
    });
    return record;
  });

  try {
    getIO().to(`user:${userId}`).emit("balance:update");
  } catch (error) {
    // Socket not initialized
  }

  return {
    result: outcome.result,
    winAmount: formatDecimal(result.winAmount),
    isJackpot: result.isJackpot,
    recordId: result.id,
    balanceAfter: formatDecimal(result.balanceAfter),
  };
};

const getPlayerHistory = async (userId, limit = 20) => {
  const records = await prisma.slotGameRecord.findMany({
    where: { userId },
    orderBy: { playedAt: "desc" },
    take: limit,
    include: { slotGame: true },
  });
  return records.map((record) => ({
    id: record.id,
    game: record.slotGame?.name,
    betAmount: formatDecimal(record.betAmount),
    winAmount: formatDecimal(record.winAmount),
    isJackpot: record.isJackpot,
    playedAt: record.playedAt,
  }));
};

const getLeaderboard = async (gameId, limit = 10) => {
  const records = await prisma.slotGameRecord.findMany({
    where: { slotGameId: gameId },
    orderBy: { winAmount: "desc" },
    take: limit,
    include: { user: { select: { username: true } } },
  });
  return records.map((record) => ({
    username: record.user?.username,
    winAmount: formatDecimal(record.winAmount),
    playedAt: record.playedAt,
  }));
};

module.exports = {
  getActiveGames,
  getGameById,
  spinSlot,
  getPlayerHistory,
  getLeaderboard,
};
