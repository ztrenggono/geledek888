const { Prisma } = require("@prisma/client");
const prisma = require("../lib/prisma");
const { getIO } = require("../lib/socket");
const { serializeLotteryDraw, formatDecimal } = require("../utils/serializers");
const { badRequest, notFound } = require("../utils/errors");

const generateTicketNumber = () =>
  `GLD-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

const normalizeNumbers = (numbers, draw) => {
  const required = draw.numbersToPick;
  const min = draw.numberRangeMin;
  const max = draw.numberRangeMax;
  const uniqueNumbers = Array.from(new Set(numbers.map((num) => Number(num))));
  if (uniqueNumbers.length !== required) {
    throw badRequest(`You must pick exactly ${required} numbers`);
  }
  uniqueNumbers.forEach((num) => {
    if (Number.isNaN(num) || num < min || num > max) {
      throw badRequest(`Numbers must be between ${min} and ${max}`);
    }
  });
  return uniqueNumbers.sort((a, b) => a - b);
};

const quickPickNumbers = (draw) => {
  const picks = [];
  while (picks.length < draw.numbersToPick) {
    const number =
      Math.floor(
        Math.random() * (draw.numberRangeMax - draw.numberRangeMin + 1),
      ) + draw.numberRangeMin;
    if (!picks.includes(number)) {
      picks.push(number);
    }
  }
  return picks.sort((a, b) => a - b);
};

const listActiveDraws = async () => {
  const draws = await prisma.lotteryDraw.findMany({
    where: { status: { in: ["upcoming", "open"] } },
    orderBy: { drawDate: "asc" },
  });
  return draws.map(serializeLotteryDraw);
};

const getDraw = async (id) => {
  const draw = await prisma.lotteryDraw.findUnique({
    where: { id: Number(id) },
  });
  if (!draw) {
    throw notFound("Lottery draw not found");
  }
  return serializeLotteryDraw(draw);
};

const purchaseTicket = async (userId, drawId, payload) => {
  const draw = await prisma.lotteryDraw.findUnique({ where: { id: drawId } });
  if (!draw || !["upcoming", "open"].includes(draw.status)) {
    throw badRequest("Draw is not available");
  }
  if (new Date(draw.drawDate) < new Date()) {
    throw badRequest("Draw already executed");
  }
  const picks = payload.selectedNumbers?.length
    ? normalizeNumbers(payload.selectedNumbers, draw)
    : quickPickNumbers(draw);
  const ticketPrice = new Prisma.Decimal(draw.ticketPrice);

  const ticket = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { balance: true },
    });
    if (!user || user.balance.lessThan(ticketPrice)) {
      throw badRequest("Insufficient balance");
    }
    const balanceBefore = user.balance;
    const balanceAfter = balanceBefore.sub(ticketPrice);
    const ticketRecord = await tx.lotteryTicket.create({
      data: {
        userId,
        lotteryDrawId: drawId,
        ticketNumber: generateTicketNumber(),
        selectedNumbers: picks,
        purchaseAmount: ticketPrice,
      },
    });
    await tx.user.update({
      where: { id: userId },
      data: { balance: balanceAfter },
    });
    await tx.transaction.create({
      data: {
        userId,
        type: "bet",
        amount: ticketPrice,
        balanceBefore,
        balanceAfter,
        status: "completed",
        description: `Lottery ticket ${ticketRecord.ticketNumber}`,
      },
    });
    await tx.lotteryDraw.update({
      where: { id: drawId },
      data: {
        totalTickets: { increment: 1 },
        totalPrizePool: { increment: ticketPrice },
      },
    });
    return ticketRecord;
  });

  try {
    getIO().to(`user:${userId}`).emit("balance:update");
  } catch (error) {
    // ignore socket errors
  }

  return {
    id: ticket.id,
    ticketNumber: ticket.ticketNumber,
    selectedNumbers: ticket.selectedNumbers,
    purchaseAmount: formatDecimal(ticket.purchaseAmount),
  };
};

const getUserTickets = async (userId) => {
  const tickets = await prisma.lotteryTicket.findMany({
    where: { userId },
    orderBy: { purchasedAt: "desc" },
    include: { draw: true },
  });
  return tickets.map((ticket) => ({
    id: ticket.id,
    ticketNumber: ticket.ticketNumber,
    selectedNumbers: ticket.selectedNumbers,
    winningAmount: formatDecimal(ticket.winningAmount),
    matchedNumbers: ticket.matchedNumbers,
    status: ticket.status,
    draw: ticket.draw ? serializeLotteryDraw(ticket.draw) : null,
  }));
};

const listResults = async () => {
  const draws = await prisma.lotteryDraw.findMany({
    where: { status: { in: ["drawn", "completed"] } },
    orderBy: { drawDate: "desc" },
  });
  return draws.map(serializeLotteryDraw);
};

const getWinners = async (drawId) => {
  const tickets = await prisma.lotteryTicket.findMany({
    where: { lotteryDrawId: drawId, isWinner: true },
    include: { user: { select: { username: true } } },
    orderBy: { winningAmount: "desc" },
  });
  return tickets.map((ticket) => ({
    username: ticket.user?.username,
    winningAmount: formatDecimal(ticket.winningAmount),
    ticketNumber: ticket.ticketNumber,
    matchedNumbers: ticket.matchedNumbers,
  }));
};

const executeDraw = async (drawId, { adminId, autoPayout = true } = {}) => {
  const draw = await prisma.lotteryDraw.findUnique({ where: { id: drawId } });
  if (!draw) {
    throw notFound("Draw not found");
  }
  if (draw.status === "drawn" || draw.status === "completed") {
    throw badRequest("Draw already executed");
  }
  const winningNumbers = quickPickNumbers(draw);
  const tickets = await prisma.lotteryTicket.findMany({
    where: { lotteryDrawId: drawId },
  });
  const winners = [];
  let payoutTotal = new Prisma.Decimal(0);
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.lotteryDraw.update({
      where: { id: drawId },
      data: {
        status: "drawn",
        winningNumbers,
        executedAt: now,
        executedBy: adminId || null,
        publishedAt: null,
        publishedBy: null,
      },
    });
    for (const ticket of tickets) {
      const selected = ticket.selectedNumbers;
      const matches = selected.filter((num) =>
        winningNumbers.includes(num),
      ).length;
      const isWinner = matches === draw.numbersToPick;
      let winningAmount = new Prisma.Decimal(0);
      if (isWinner) {
        winners.push(ticket.id);
      }
      await tx.lotteryTicket.update({
        where: { id: ticket.id },
        data: {
          matchedNumbers: matches,
          isWinner,
          status: isWinner && autoPayout ? "claimed" : "checked",
          winningAmount,
        },
      });
    }
    if (winners.length && autoPayout) {
      const prizePerWinner = new Prisma.Decimal(draw.jackpotAmount).div(
        winners.length,
      );
      for (const winnerId of winners) {
        const ticket = tickets.find((t) => t.id === winnerId);
        await tx.lotteryTicket.update({
          where: { id: winnerId },
          data: { winningAmount: prizePerWinner, status: "claimed" },
        });
        const user = await tx.user.findUnique({
          where: { id: ticket.userId },
          select: { balance: true },
        });
        const balanceBefore = user.balance;
        const balanceAfter = balanceBefore.add(prizePerWinner);
        await tx.user.update({
          where: { id: ticket.userId },
          data: { balance: balanceAfter },
        });
        await tx.transaction.create({
          data: {
            userId: ticket.userId,
            type: "win",
            amount: prizePerWinner,
            balanceBefore,
            balanceAfter,
            status: "completed",
            description: `Lottery win ${ticket.ticketNumber}`,
          },
        });
        payoutTotal = payoutTotal.add(prizePerWinner);
      }
    }
    await tx.lotteryResult.upsert({
      where: { drawId },
      update: {
        numbers: winningNumbers,
        rngSeed: String(Date.now()),
        payoutSummary: {
          totalTickets: tickets.length,
          winners: winners.length,
          totalPaid: payoutTotal.toString(),
        },
        autoPayout,
        publishedAt: null,
      },
      create: {
        drawId,
        numbers: winningNumbers,
        rngSeed: String(Date.now()),
        payoutSummary: {
          totalTickets: tickets.length,
          winners: winners.length,
          totalPaid: payoutTotal.toString(),
        },
        autoPayout,
      },
    });
  });
  try {
    const io = getIO();
    winners.forEach((winnerId) => {
      const ticket = tickets.find((t) => t.id === winnerId);
      if (ticket) {
        io.to(`user:${ticket.userId}`).emit("lottery:win", {
          ticketNumber: ticket.ticketNumber,
          drawId,
          winningNumbers,
        });
      }
    });
  } catch (error) {
    // socket not critical
  }
  return { winningNumbers, winners: winners.length };
};

const publishResults = async (drawId, adminId) => {
  const draw = await prisma.lotteryDraw.findUnique({ where: { id: drawId } });
  if (!draw) {
    throw notFound("Draw not found");
  }
  if (!draw.executedAt) {
    throw badRequest("Draw has not been executed");
  }
  if (draw.publishedAt) {
    throw badRequest("Winning numbers already published");
  }
  const executedAt = new Date(draw.executedAt);
  const now = new Date();
  const diffMs = now.getTime() - executedAt.getTime();
  const hardLimit = 5 * 60 * 1000;
  if (diffMs > hardLimit) {
    throw badRequest("Publishing window exceeded (5 minutes)");
  }
  const updated = await prisma.$transaction(async (tx) => {
    await tx.lotteryResult.update({
      where: { drawId },
      data: { publishedAt: now },
    });
    return tx.lotteryDraw.update({
      where: { id: drawId },
      data: {
        status: "completed",
        publishedAt: now,
        publishedBy: adminId || null,
      },
    });
  });
  try {
    const io = getIO();
    io.emit("lottery:published", {
      drawId,
      winningNumbers: updated.winningNumbers,
    });
  } catch (error) {
    // ignore socket issues
  }
  return serializeLotteryDraw(updated);
};

module.exports = {
  listActiveDraws,
  getDraw,
  purchaseTicket,
  getUserTickets,
  listResults,
  getWinners,
  executeDraw,
  publishResults,
};
