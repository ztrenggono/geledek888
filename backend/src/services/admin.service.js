const { Prisma } = require("@prisma/client");
const prisma = require("../lib/prisma");
const lotteryService = require("./lottery.service");
const financeService = require("./finance.service");
const {
  sanitizeUser,
  serializeSlotGame,
  serializeLotteryDraw,
  serializeTransaction,
  serializeJackpotPool,
  formatDecimal,
} = require("../utils/serializers");
const { badRequest, notFound } = require("../utils/errors");

const logAdminAction = (adminId, action, entityType, entityId, options = {}) =>
  prisma.adminLog.create({
    data: {
      adminId,
      action,
      entityType,
      entityId,
      beforeState: options.beforeState,
      afterState: options.afterState,
      metadata: options.metadata,
      ipAddress: options.ipAddress,
    },
  });

const toDecimal = (value) =>
  value === undefined || value === null ? undefined : new Prisma.Decimal(value);

const recordSlotVersion = async (adminId, slot) =>
  prisma.slotGameVersion.create({
    data: {
      slotGameId: slot.id,
      rtpPercentage: slot.rtpPercentage,
      minBet: slot.minBet,
      maxBet: slot.maxBet,
      changeReason: `Updated by admin ${adminId}`,
      changedBy: adminId,
    },
  });

const listUsers = async ({ page = 1, limit = 20, status, search }) => {
  const where = {};
  if (status) {
    where.status = status;
  }
  if (search) {
    where.OR = [
      { email: { contains: search, mode: "insensitive" } },
      { username: { contains: search, mode: "insensitive" } },
    ];
  }
  const take = Math.min(limit, 100);
  const skip = (page - 1) * take;
  const [items, total] = await Promise.all([
    prisma.user.findMany({ where, skip, take, orderBy: { createdAt: "desc" } }),
    prisma.user.count({ where }),
  ]);
  return {
    items: items.map(sanitizeUser),
    pagination: { page, limit: take, total },
  };
};

const getUser = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw notFound("User not found");
  }
  return sanitizeUser(user);
};

const updateUserStatus = async (adminId, userId, { status, reason }) => {
  const previous = await prisma.user.findUnique({
    where: { id: userId },
    select: { status: true, statusReason: true },
  });
  if (!previous) {
    throw notFound("User not found");
  }
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      status,
      statusReason: reason,
      statusChangedBy: adminId,
      statusChangedAt: new Date(),
    },
  });
  await logAdminAction(adminId, "user_update", "user", userId, {
    metadata: { status, reason },
    beforeState: previous,
    afterState: { status: user.status, statusReason: user.statusReason },
  });
  return sanitizeUser(user);
};

const adjustUserBalance = async (adminId, userId, { amount, reason }) => {
  if (!amount || amount === 0) {
    throw badRequest("Amount must be non-zero");
  }
  const delta = new Prisma.Decimal(amount);
  const user = await prisma.$transaction(async (tx) => {
    const current = await tx.user.findUnique({
      where: { id: userId },
      select: { balance: true },
    });
    if (!current) {
      throw notFound("User not found");
    }
    const balanceBefore = current.balance;
    const balanceAfter = balanceBefore.add(delta);
    await tx.user.update({
      where: { id: userId },
      data: { balance: balanceAfter },
    });
    await tx.transaction.create({
      data: {
        userId,
        type: "adjustment",
        amount: delta.abs(),
        balanceBefore,
        balanceAfter,
        status: "completed",
        description: reason || "Manual balance adjustment",
      },
    });
    return balanceAfter;
  });
  await logAdminAction(adminId, "balance_adjustment", "user", userId, {
    amount,
    reason,
  });
  return { balance: formatDecimal(user) };
};

const getUserActivity = async (userId) => {
  const [transactions, slotRecords, tickets] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.slotGameRecord.findMany({
      where: { userId },
      orderBy: { playedAt: "desc" },
      take: 10,
    }),
    prisma.lotteryTicket.findMany({
      where: { userId },
      orderBy: { purchasedAt: "desc" },
      take: 10,
    }),
  ]);
  return {
    transactions: transactions.map(serializeTransaction),
    slotRecords: slotRecords.map((record) => ({
      ...record,
      betAmount: formatDecimal(record.betAmount),
      winAmount: formatDecimal(record.winAmount),
    })),
    tickets: tickets.map((ticket) => ({
      ...ticket,
      purchaseAmount: formatDecimal(ticket.purchaseAmount),
      winningAmount: formatDecimal(ticket.winningAmount),
    })),
  };
};

const createSlotGame = async (adminId, data) => {
  const slot = await prisma.slotGame.create({
    data: {
      ...data,
      rtpPercentage: toDecimal(data.rtpPercentage),
      minBet: toDecimal(data.minBet),
      maxBet: toDecimal(data.maxBet),
      jackpotAmount: toDecimal(data.jackpotAmount || 0),
      currency: data.currency || "USD",
      updatedBy: adminId,
      deletedAt: null,
    },
  });
  await recordSlotVersion(adminId, slot);
  await logAdminAction(adminId, "slot_update", "slot_game", slot.id, {
    action: "create",
  });
  return serializeSlotGame(slot);
};

const updateSlotGame = async (adminId, slotId, data) => {
  const slot = await prisma.slotGame.update({
    where: { id: slotId },
    data: {
      ...data,
      rtpPercentage: toDecimal(data.rtpPercentage),
      minBet: toDecimal(data.minBet),
      maxBet: toDecimal(data.maxBet),
      jackpotAmount: toDecimal(data.jackpotAmount || 0),
      currency: data.currency || "USD",
      updatedBy: adminId,
    },
  });
  await recordSlotVersion(adminId, slot);
  await logAdminAction(adminId, "slot_update", "slot_game", slot.id, {
    action: "update",
  });
  return serializeSlotGame(slot);
};

const deleteSlotGame = async (adminId, slotId) => {
  await prisma.slotGame.update({
    where: { id: slotId },
    data: { deletedAt: new Date(), isActive: false, updatedBy: adminId },
  });
  await logAdminAction(adminId, "slot_update", "slot_game", slotId, {
    action: "delete",
  });
};

const toggleSlotGame = async (adminId, slotId, isActive) => {
  const slot = await prisma.slotGame.update({
    where: { id: slotId },
    data: { isActive, updatedBy: adminId },
  });
  await logAdminAction(adminId, "slot_update", "slot_game", slotId, {
    action: "toggle",
    isActive,
  });
  return serializeSlotGame(slot);
};

const listJackpotPools = async () => {
  const pools = await prisma.jackpotPool.findMany({
    orderBy: { updatedAt: "desc" },
    include: { slotGame: { select: { id: true, name: true } } },
  });
  return pools.map((pool) => ({
    ...serializeJackpotPool(pool),
    slotGame: pool.slotGame
      ? { id: pool.slotGame.id, name: pool.slotGame.name }
      : null,
  }));
};

const upsertJackpotPool = async (adminId, data) => {
  const payload = {
    slotGameId: data.scope === "per_slot" ? data.slotGameId : null,
    scope: data.scope || "per_slot",
    name: data.name,
    currentAmount: toDecimal(data.currentAmount ?? data.baseAmount),
    baseAmount: toDecimal(data.baseAmount),
    capAmount: toDecimal(data.capAmount),
    incrementRule: data.incrementRule,
    updatedBy: adminId,
  };
  const pool = data.id
    ? await prisma.jackpotPool.update({
        where: { id: data.id },
        data: payload,
        include: { slotGame: { select: { id: true, name: true } } },
      })
    : await prisma.jackpotPool.create({
        data: payload,
        include: { slotGame: { select: { id: true, name: true } } },
      });
  await logAdminAction(adminId, "system_setting", "jackpot_pool", pool.id, {
    metadata: { action: data.id ? "update" : "create", scope: pool.scope },
  });
  return {
    ...serializeJackpotPool(pool),
    slotGame: pool.slotGame
      ? { id: pool.slotGame.id, name: pool.slotGame.name }
      : null,
  };
};

const resetJackpotPool = async (adminId, poolId, amount) => {
  const pool = await prisma.jackpotPool.findUnique({ where: { id: poolId } });
  if (!pool) {
    throw notFound("Jackpot pool not found");
  }
  const nextAmount =
    amount === undefined || amount === null
      ? pool.baseAmount
      : toDecimal(amount);
  const updated = await prisma.jackpotPool.update({
    where: { id: poolId },
    data: {
      currentAmount: nextAmount,
      lastResetAt: new Date(),
      updatedBy: adminId,
    },
    include: { slotGame: { select: { id: true, name: true } } },
  });
  await logAdminAction(adminId, "system_setting", "jackpot_pool", poolId, {
    metadata: { action: "reset", amount: formatDecimal(nextAmount) },
  });
  return {
    ...serializeJackpotPool(updated),
    slotGame: updated.slotGame
      ? { id: updated.slotGame.id, name: updated.slotGame.name }
      : null,
  };
};

const createLotteryDraw = async (adminId, data) => {
  const draw = await prisma.lotteryDraw.create({
    data: {
      ...data,
      ticketPrice: toDecimal(data.ticketPrice),
      jackpotAmount: toDecimal(data.jackpotAmount),
    },
  });
  await logAdminAction(adminId, "lottery_update", "lottery_draw", draw.id, {
    action: "create",
  });
  return serializeLotteryDraw(draw);
};

const updateLotteryDraw = async (adminId, drawId, data) => {
  const draw = await prisma.lotteryDraw.update({
    where: { id: drawId },
    data: {
      ...data,
      ticketPrice: toDecimal(data.ticketPrice),
      jackpotAmount: toDecimal(data.jackpotAmount),
    },
  });
  await logAdminAction(adminId, "lottery_update", "lottery_draw", draw.id, {
    action: "update",
  });
  return serializeLotteryDraw(draw);
};

const executeLotteryDraw = async (adminId, drawId) => {
  const result = await lotteryService.executeDraw(drawId, { adminId });
  await logAdminAction(adminId, "lottery_update", "lottery_draw", drawId, {
    metadata: { action: "execute", winners: result.winners },
  });
  return result;
};

const publishLotteryDraw = async (adminId, drawId) => {
  const result = await lotteryService.publishResults(drawId, adminId);
  await logAdminAction(adminId, "lottery_update", "lottery_draw", drawId, {
    metadata: { action: "publish" },
  });
  return result;
};

const listWithdrawals = async (status = "pending") =>
  financeService.listRequests({ type: "withdrawal", status });

const approveWithdrawal = async (adminId, withdrawalId, referenceId) => {
  const updated = await financeService.reviewRequest(adminId, withdrawalId, {
    decision: "approve",
    referenceId,
    expectedType: "withdrawal",
  });
  await logAdminAction(
    adminId,
    "withdrawal_review",
    "finance_request",
    withdrawalId,
    {
      metadata: { action: "approve", referenceId },
      afterState: {
        status: updated.status,
        approvalStage: updated.approvalStage,
      },
    },
  );
  return updated;
};

const rejectWithdrawal = async (adminId, withdrawalId, reason) => {
  const updated = await financeService.reviewRequest(adminId, withdrawalId, {
    decision: "reject",
    note: reason,
    expectedType: "withdrawal",
  });
  await logAdminAction(
    adminId,
    "withdrawal_review",
    "finance_request",
    withdrawalId,
    {
      metadata: { action: "reject", reason },
      afterState: { status: updated.status },
    },
  );
  return updated;
};

const listDeposits = async (status = "pending") =>
  financeService.listRequests({ type: "deposit", status });

const approveDeposit = async (adminId, requestId, referenceId) => {
  const updated = await financeService.reviewRequest(adminId, requestId, {
    decision: "approve",
    referenceId,
    expectedType: "deposit",
  });
  await logAdminAction(
    adminId,
    "withdrawal_review",
    "finance_request",
    requestId,
    {
      metadata: { action: "approve_deposit", referenceId },
      afterState: {
        status: updated.status,
        approvalStage: updated.approvalStage,
      },
    },
  );
  return updated;
};

const rejectDeposit = async (adminId, requestId, reason) => {
  const updated = await financeService.reviewRequest(adminId, requestId, {
    decision: "reject",
    note: reason,
    expectedType: "deposit",
  });
  await logAdminAction(
    adminId,
    "withdrawal_review",
    "finance_request",
    requestId,
    {
      metadata: { action: "reject_deposit", reason },
      afterState: { status: updated.status },
    },
  );
  return updated;
};

const financialReport = async () => {
  const [totalUsers, totalBalance, totalDeposits, totalWithdrawals] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.aggregate({ _sum: { balance: true } }),
      prisma.transaction.aggregate({
        where: { type: "deposit" },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: { type: "withdrawal" },
        _sum: { amount: true },
      }),
    ]);
  return {
    totalUsers,
    totalUserBalance: formatDecimal(totalBalance._sum.balance || 0),
    deposits: formatDecimal(totalDeposits._sum.amount || 0),
    withdrawals: formatDecimal(totalWithdrawals._sum.amount || 0),
  };
};

const analyticsOverview = async () => {
  const [activeUsers, activeGames, openDraws, revenue] = await Promise.all([
    prisma.user.count({ where: { status: "active" } }),
    prisma.slotGame.count({ where: { isActive: true, deletedAt: null } }),
    prisma.lotteryDraw.count({
      where: { status: { in: ["upcoming", "open"] } },
    }),
    prisma.transaction.aggregate({
      where: { type: { in: ["deposit", "withdrawal"] } },
      _sum: { amount: true },
    }),
  ]);
  return {
    activeUsers,
    activeGames,
    openDraws,
    volume: formatDecimal(revenue._sum.amount || 0),
  };
};

const revenueAnalytics = async () => {
  const data = await prisma.transaction.groupBy({
    by: ["type"],
    _sum: { amount: true },
  });
  return data.map((item) => ({
    type: item.type,
    amount: formatDecimal(item._sum.amount || 0),
  }));
};

const userAnalytics = async () => {
  const [active, suspended, banned] = await Promise.all([
    prisma.user.count({ where: { status: "active" } }),
    prisma.user.count({ where: { status: "suspended" } }),
    prisma.user.count({ where: { status: "banned" } }),
  ]);
  return { active, suspended, banned };
};

const gameAnalytics = async () => {
  const games = await prisma.slotGameRecord.groupBy({
    by: ["slotGameId"],
    where: { slotGameId: { not: null } },
    _sum: { winAmount: true },
    _avg: { betAmount: true },
    _count: { _all: true },
  });
  const enriched = await Promise.all(
    games.map(async (game) => {
      const slot = await prisma.slotGame.findUnique({
        where: { id: game.slotGameId },
      });
      return {
        slotGameId: game.slotGameId,
        name: slot?.name,
        totalWins: formatDecimal(game._sum.winAmount || 0),
        averageBet: formatDecimal(game._avg.betAmount || 0),
        spins: game._count._all,
      };
    }),
  );
  return enriched;
};

module.exports = {
  listUsers,
  getUser,
  updateUserStatus,
  adjustUserBalance,
  getUserActivity,
  createSlotGame,
  updateSlotGame,
  deleteSlotGame,
  toggleSlotGame,
  createLotteryDraw,
  updateLotteryDraw,
  executeLotteryDraw,
  publishLotteryDraw,
  listJackpotPools,
  upsertJackpotPool,
  resetJackpotPool,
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
