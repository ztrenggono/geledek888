const { Prisma } = require('@prisma/client');
const prisma = require('../lib/prisma');
const lotteryService = require('./lottery.service');
const {
  sanitizeUser,
  serializeSlotGame,
  serializeLotteryDraw,
  serializeTransaction,
  formatDecimal
} = require('../utils/serializers');
const { badRequest, notFound } = require('../utils/errors');

const logAdminAction = (adminId, action, entity, entityId, metadata) =>
  prisma.adminLog.create({ data: { adminId, action, entity, entityId, metadata } });

const toDecimal = (value) => (value === undefined || value === null ? undefined : new Prisma.Decimal(value));

const listUsers = async ({ page = 1, limit = 20, status, search }) => {
  const where = {};
  if (status) {
    where.status = status;
  }
  if (search) {
    where.OR = [
      { email: { contains: search, mode: 'insensitive' } },
      { username: { contains: search, mode: 'insensitive' } }
    ];
  }
  const take = Math.min(limit, 100);
  const skip = (page - 1) * take;
  const [items, total] = await Promise.all([
    prisma.user.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
    prisma.user.count({ where })
  ]);
  return {
    items: items.map(sanitizeUser),
    pagination: { page, limit: take, total }
  };
};

const getUser = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw notFound('User not found');
  }
  return sanitizeUser(user);
};

const updateUserStatus = async (adminId, userId, status) => {
  const user = await prisma.user.update({ where: { id: userId }, data: { status } });
  await logAdminAction(adminId, 'user_update', 'user', userId, { status });
  return sanitizeUser(user);
};

const adjustUserBalance = async (adminId, userId, { amount, reason }) => {
  if (!amount || amount === 0) {
    throw badRequest('Amount must be non-zero');
  }
  const delta = new Prisma.Decimal(amount);
  const user = await prisma.$transaction(async (tx) => {
    const current = await tx.user.findUnique({ where: { id: userId }, select: { balance: true } });
    if (!current) {
      throw notFound('User not found');
    }
    const balanceBefore = current.balance;
    const balanceAfter = balanceBefore.add(delta);
    await tx.user.update({ where: { id: userId }, data: { balance: balanceAfter } });
    await tx.transaction.create({
      data: {
        userId,
        type: 'adjustment',
        amount: delta.abs(),
        balanceBefore,
        balanceAfter,
        status: 'completed',
        description: reason || 'Manual balance adjustment'
      }
    });
    return balanceAfter;
  });
  await logAdminAction(adminId, 'balance_adjustment', 'user', userId, { amount, reason });
  return { balance: formatDecimal(user) };
};

const getUserActivity = async (userId) => {
  const [transactions, slotRecords, tickets] = await Promise.all([
    prisma.transaction.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 10 }),
    prisma.slotGameRecord.findMany({ where: { userId }, orderBy: { playedAt: 'desc' }, take: 10 }),
    prisma.lotteryTicket.findMany({ where: { userId }, orderBy: { purchasedAt: 'desc' }, take: 10 })
  ]);
  return {
    transactions: transactions.map(serializeTransaction),
    slotRecords: slotRecords.map((record) => ({
      ...record,
      betAmount: formatDecimal(record.betAmount),
      winAmount: formatDecimal(record.winAmount)
    })),
    tickets: tickets.map((ticket) => ({
      ...ticket,
      purchaseAmount: formatDecimal(ticket.purchaseAmount),
      winningAmount: formatDecimal(ticket.winningAmount)
    }))
  };
};

const createSlotGame = async (adminId, data) => {
  const slot = await prisma.slotGame.create({
    data: {
      ...data,
      rtpPercentage: toDecimal(data.rtpPercentage),
      minBet: toDecimal(data.minBet),
      maxBet: toDecimal(data.maxBet),
      jackpotAmount: toDecimal(data.jackpotAmount || 0)
    }
  });
  await logAdminAction(adminId, 'slot_update', 'slot_game', slot.id, { action: 'create' });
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
      jackpotAmount: toDecimal(data.jackpotAmount || 0)
    }
  });
  await logAdminAction(adminId, 'slot_update', 'slot_game', slot.id, { action: 'update' });
  return serializeSlotGame(slot);
};

const deleteSlotGame = async (adminId, slotId) => {
  await prisma.slotGame.delete({ where: { id: slotId } });
  await logAdminAction(adminId, 'slot_update', 'slot_game', slotId, { action: 'delete' });
};

const toggleSlotGame = async (adminId, slotId, isActive) => {
  const slot = await prisma.slotGame.update({ where: { id: slotId }, data: { isActive } });
  await logAdminAction(adminId, 'slot_update', 'slot_game', slotId, { action: 'toggle', isActive });
  return serializeSlotGame(slot);
};

const createLotteryDraw = async (adminId, data) => {
  const draw = await prisma.lotteryDraw.create({
    data: {
      ...data,
      ticketPrice: toDecimal(data.ticketPrice),
      jackpotAmount: toDecimal(data.jackpotAmount)
    }
  });
  await logAdminAction(adminId, 'lottery_update', 'lottery_draw', draw.id, { action: 'create' });
  return serializeLotteryDraw(draw);
};

const updateLotteryDraw = async (adminId, drawId, data) => {
  const draw = await prisma.lotteryDraw.update({
    where: { id: drawId },
    data: {
      ...data,
      ticketPrice: toDecimal(data.ticketPrice),
      jackpotAmount: toDecimal(data.jackpotAmount)
    }
  });
  await logAdminAction(adminId, 'lottery_update', 'lottery_draw', draw.id, { action: 'update' });
  return serializeLotteryDraw(draw);
};

const executeLotteryDraw = async (adminId, drawId) => {
  const result = await lotteryService.executeDraw(drawId);
  await logAdminAction(adminId, 'lottery_update', 'lottery_draw', drawId, { action: 'execute' });
  return result;
};

const listWithdrawals = async (status) => {
  const where = status ? { status } : {};
  const items = await prisma.withdrawalRequest.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { username: true, email: true } } }
  });
  return items.map((item) => ({
    ...item,
    amount: formatDecimal(item.amount)
  }));
};

const approveWithdrawal = async (adminId, withdrawalId, referenceId) => {
  const existing = await prisma.withdrawalRequest.findUnique({ where: { id: withdrawalId } });
  if (!existing || existing.status !== 'pending') {
    throw badRequest('Withdrawal cannot be approved');
  }
  const withdrawal = await prisma.withdrawalRequest.update({
    where: { id: withdrawalId },
    data: { status: 'approved', referenceId, reviewedAt: new Date(), reviewedBy: adminId }
  });
  await logAdminAction(adminId, 'withdrawal_review', 'withdrawal', withdrawalId, { action: 'approve', referenceId });
  return { ...withdrawal, amount: formatDecimal(withdrawal.amount) };
};

const rejectWithdrawal = async (adminId, withdrawalId, reason) => {
  const withdrawal = await prisma.withdrawalRequest.findUnique({ where: { id: withdrawalId } });
  if (!withdrawal) {
    throw notFound('Withdrawal not found');
  }
  if (withdrawal.status !== 'pending') {
    throw badRequest('Withdrawal already processed');
  }
  await prisma.$transaction(async (tx) => {
    await tx.withdrawalRequest.update({
      where: { id: withdrawalId },
      data: { status: 'rejected', reviewedAt: new Date(), reviewedBy: adminId, notes: reason }
    });
    const user = await tx.user.findUnique({ where: { id: withdrawal.userId }, select: { balance: true } });
    const balanceBefore = user.balance;
    const balanceAfter = balanceBefore.add(withdrawal.amount);
    await tx.user.update({ where: { id: withdrawal.userId }, data: { balance: balanceAfter } });
    await tx.transaction.create({
      data: {
        userId: withdrawal.userId,
        type: 'refund',
        amount: withdrawal.amount,
        balanceBefore,
        balanceAfter,
        status: 'completed',
        description: `Withdrawal rejected: ${reason || 'No reason'}`
      }
    });
  });
  await logAdminAction(adminId, 'withdrawal_review', 'withdrawal', withdrawalId, { action: 'reject', reason });
};

const listDeposits = async () => {
  const deposits = await prisma.transaction.findMany({
    where: { type: 'deposit' },
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { user: { select: { username: true } } }
  });
  return deposits.map((deposit) => ({
    ...serializeTransaction(deposit),
    user: deposit.user
  }));
};

const financialReport = async () => {
  const [totalUsers, totalBalance, totalDeposits, totalWithdrawals] = await Promise.all([
    prisma.user.count(),
    prisma.user.aggregate({ _sum: { balance: true } }),
    prisma.transaction.aggregate({ where: { type: 'deposit' }, _sum: { amount: true } }),
    prisma.transaction.aggregate({ where: { type: 'withdrawal' }, _sum: { amount: true } })
  ]);
  return {
    totalUsers,
    totalUserBalance: formatDecimal(totalBalance._sum.balance || 0),
    deposits: formatDecimal(totalDeposits._sum.amount || 0),
    withdrawals: formatDecimal(totalWithdrawals._sum.amount || 0)
  };
};

const analyticsOverview = async () => {
  const [activeUsers, activeGames, openDraws, revenue] = await Promise.all([
    prisma.user.count({ where: { status: 'active' } }),
    prisma.slotGame.count({ where: { isActive: true } }),
    prisma.lotteryDraw.count({ where: { status: { in: ['upcoming', 'open'] } } }),
    prisma.transaction.aggregate({ where: { type: { in: ['deposit', 'withdrawal'] } }, _sum: { amount: true } })
  ]);
  return {
    activeUsers,
    activeGames,
    openDraws,
    volume: formatDecimal(revenue._sum.amount || 0)
  };
};

const revenueAnalytics = async () => {
  const data = await prisma.transaction.groupBy({
    by: ['type'],
    _sum: { amount: true }
  });
  return data.map((item) => ({ type: item.type, amount: formatDecimal(item._sum.amount || 0) }));
};

const userAnalytics = async () => {
  const [active, suspended, banned] = await Promise.all([
    prisma.user.count({ where: { status: 'active' } }),
    prisma.user.count({ where: { status: 'suspended' } }),
    prisma.user.count({ where: { status: 'banned' } })
  ]);
  return { active, suspended, banned };
};

const gameAnalytics = async () => {
  const games = await prisma.slotGameRecord.groupBy({
    by: ['slotGameId'],
    where: { slotGameId: { not: null } },
    _sum: { winAmount: true },
    _avg: { betAmount: true },
    _count: { _all: true }
  });
  const enriched = await Promise.all(
    games.map(async (game) => {
      const slot = await prisma.slotGame.findUnique({ where: { id: game.slotGameId } });
      return {
        slotGameId: game.slotGameId,
        name: slot?.name,
        totalWins: formatDecimal(game._sum.winAmount || 0),
        averageBet: formatDecimal(game._avg.betAmount || 0),
        spins: game._count._all
      };
    })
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
  listWithdrawals,
  approveWithdrawal,
  rejectWithdrawal,
  listDeposits,
  financialReport,
  analyticsOverview,
  revenueAnalytics,
  userAnalytics,
  gameAnalytics
};
