const { Prisma } = require('@prisma/client');
const prisma = require('../lib/prisma');
const { serializeTransaction, formatDecimal } = require('../utils/serializers');
const { badRequest, notFound } = require('../utils/errors');

const deposit = async (userId, { amount, method, referenceId }) => {
  if (amount <= 0) {
    throw badRequest('Amount must be positive');
  }
  const decimalAmount = new Prisma.Decimal(amount);
  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { balance: true } });
    const balanceBefore = user.balance;
    const balanceAfter = balanceBefore.add(decimalAmount);
    await tx.user.update({ where: { id: userId }, data: { balance: balanceAfter } });
    const transaction = await tx.transaction.create({
      data: {
        userId,
        type: 'deposit',
        amount: decimalAmount,
        balanceBefore,
        balanceAfter,
        status: 'completed',
        paymentMethod: method,
        referenceId,
        description: 'Manual deposit'
      }
    });
    return serializeTransaction(transaction);
  });
  return result;
};

const createWithdrawalRequest = async (userId, { amount, method, notes }) => {
  if (amount <= 0) {
    throw badRequest('Amount must be positive');
  }
  const decimalAmount = new Prisma.Decimal(amount);
  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { balance: true } });
    if (user.balance.lessThan(decimalAmount)) {
      throw badRequest('Insufficient balance');
    }
    const balanceBefore = user.balance;
    const balanceAfter = balanceBefore.sub(decimalAmount);
    await tx.user.update({ where: { id: userId }, data: { balance: balanceAfter } });
    const [transaction, withdrawal] = await Promise.all([
      tx.transaction.create({
        data: {
          userId,
          type: 'withdrawal',
          amount: decimalAmount,
          balanceBefore,
          balanceAfter,
          status: 'pending',
          paymentMethod: method,
          description: 'Withdrawal request'
        }
      }),
      tx.withdrawalRequest.create({
        data: {
          userId,
          amount: decimalAmount,
          method,
          notes
        }
      })
    ]);
    return {
      transaction: serializeTransaction(transaction),
      withdrawal: {
        ...withdrawal,
        amount: formatDecimal(withdrawal.amount)
      }
    };
  });
  return result;
};

const listTransactions = async (userId, page = 1, limit = 20) => {
  const take = Math.min(limit, 100);
  const skip = (page - 1) * take;
  const [items, total] = await Promise.all([
    prisma.transaction.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, skip, take }),
    prisma.transaction.count({ where: { userId } })
  ]);
  return {
    items: items.map(serializeTransaction),
    pagination: { page, limit: take, total }
  };
};

const getTransactionById = async (userId, transactionId) => {
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, userId }
  });
  if (!transaction) {
    throw notFound('Transaction not found');
  }
  return serializeTransaction(transaction);
};

module.exports = {
  deposit,
  createWithdrawalRequest,
  listTransactions,
  getTransactionById
};
