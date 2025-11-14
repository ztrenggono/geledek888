const prisma = require("../lib/prisma");
const adminService = require("./admin.service");
const financeService = require("./finance.service");
const {
  serializeSlotGame,
  serializeLotteryDraw,
} = require("../utils/serializers");

const getSnapshot = async () => {
  const [stats, users, slots, draws, deposits, withdrawals, jackpots] =
    await Promise.all([
      prisma.$transaction([
        prisma.user.count({ where: { status: "active" } }),
        prisma.financeRequest.count({ where: { status: "pending" } }),
        prisma.lotteryDraw.count({
          where: { status: { in: ["upcoming", "open", "drawn"] } },
        }),
      ]),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true,
          username: true,
          email: true,
          status: true,
          role: true,
          createdAt: true,
        },
      }),
      prisma.slotGame.findMany({
        where: { deletedAt: null },
        orderBy: { updatedAt: "desc" },
        take: 10,
      }),
      prisma.lotteryDraw.findMany({
        where: { status: { in: ["upcoming", "open", "drawn"] } },
        orderBy: { drawDate: "asc" },
        take: 5,
      }),
      financeService.listRequests({
        type: "deposit",
        status: "pending",
        limit: 10,
      }),
      financeService.listRequests({
        type: "withdrawal",
        status: "pending",
        limit: 10,
      }),
      adminService.listJackpotPools(),
    ]);
  return {
    stats: {
      activeUsers: stats[0],
      pendingFinance: stats[1],
      openDraws: stats[2],
    },
    users: users.map((user) => ({
      id: user.id,
      username: user.username,
      email: user.email,
      status: user.status,
      role: user.role,
      createdAt: user.createdAt,
    })),
    slotGames: slots.map(serializeSlotGame),
    draws: draws.map(serializeLotteryDraw),
    finance: {
      deposits,
      withdrawals,
    },
    jackpots,
  };
};

const getFinanceQueues = async () => ({
  deposits: await financeService.listRequests({
    type: "deposit",
    status: "pending",
  }),
  withdrawals: await financeService.listRequests({
    type: "withdrawal",
    status: "pending",
  }),
});

const reviewFinanceRequest = (adminId, requestId, payload) =>
  financeService.reviewRequest(adminId, requestId, payload);

const saveJackpot = (adminId, payload) =>
  adminService.upsertJackpotPool(adminId, payload);

const resetJackpot = (adminId, jackpotId, amount) =>
  adminService.resetJackpotPool(adminId, jackpotId, amount);

const listJackpots = () => adminService.listJackpotPools();

module.exports = {
  getSnapshot,
  getFinanceQueues,
  reviewFinanceRequest,
  saveJackpot,
  resetJackpot,
  listJackpots,
};
