const prisma = require('../lib/prisma');
const { sanitizeUser, serializeTransaction, formatDecimal } = require('../utils/serializers');
const { notFound } = require('../utils/errors');

const getProfile = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw notFound('User not found');
  }
  return sanitizeUser(user);
};

const updateProfile = async (userId, payload) => {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      fullName: payload.fullName,
      phoneNumber: payload.phoneNumber
    }
  });
  return sanitizeUser(user);
};

const getBalance = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { balance: true } });
  if (!user) {
    throw notFound();
  }
  return { balance: formatDecimal(user.balance) };
};

const getTransactions = async (userId, page = 1, limit = 20) => {
  const take = Math.min(limit, 100);
  const skip = (page - 1) * take;
  const [items, total] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take
    }),
    prisma.transaction.count({ where: { userId } })
  ]);
  return {
    items: items.map(serializeTransaction),
    pagination: {
      page,
      limit: take,
      total
    }
  };
};

module.exports = {
  getProfile,
  updateProfile,
  getBalance,
  getTransactions
};
