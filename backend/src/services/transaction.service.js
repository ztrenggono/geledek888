const { Prisma } = require("@prisma/client");
const prisma = require("../lib/prisma");
const env = require("../config/env");
const {
  serializeTransaction,
  serializeFinanceRequest,
} = require("../utils/serializers");
const { badRequest, notFound } = require("../utils/errors");

const approvalThreshold = new Prisma.Decimal(env.financeApprovalThreshold || 0);

const getApprovalConfig = (decimalAmount) => {
  const requiresDual =
    approvalThreshold.greaterThan(0) &&
    decimalAmount.greaterThanOrEqualTo(approvalThreshold);
  return {
    requiredApprovals: requiresDual ? 2 : 1,
    thresholdAmount: approvalThreshold,
  };
};

const deposit = async (userId, { amount, method, referenceId }) => {
  if (amount <= 0) {
    throw badRequest("Amount must be positive");
  }
  const decimalAmount = new Prisma.Decimal(amount);
  const { requiredApprovals, thresholdAmount } =
    getApprovalConfig(decimalAmount);
  const request = await prisma.financeRequest.create({
    data: {
      userId,
      type: "deposit",
      amount: decimalAmount,
      method,
      referenceId,
      requiredApprovals,
      thresholdAmount,
    },
  });
  return serializeFinanceRequest(request);
};

const createWithdrawalRequest = async (userId, { amount, method, notes }) => {
  if (amount <= 0) {
    throw badRequest("Amount must be positive");
  }
  const decimalAmount = new Prisma.Decimal(amount);
  const { requiredApprovals, thresholdAmount } =
    getApprovalConfig(decimalAmount);
  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { balance: true },
    });
    if (user.balance.lessThan(decimalAmount)) {
      throw badRequest("Insufficient balance");
    }
    const balanceBefore = user.balance;
    const balanceAfter = balanceBefore.sub(decimalAmount);
    await tx.user.update({
      where: { id: userId },
      data: { balance: balanceAfter },
    });
    const transaction = await tx.transaction.create({
      data: {
        userId,
        type: "withdrawal",
        amount: decimalAmount,
        balanceBefore,
        balanceAfter,
        status: "pending",
        paymentMethod: method,
        description: "Withdrawal request",
      },
    });
    const request = await tx.financeRequest.create({
      data: {
        userId,
        type: "withdrawal",
        amount: decimalAmount,
        method,
        requiredApprovals,
        thresholdAmount,
        transactionId: transaction.id,
        metadata: notes ? { notes } : undefined,
      },
    });
    return {
      transaction: serializeTransaction(transaction),
      request: serializeFinanceRequest(request),
    };
  });
  return result;
};

const listTransactions = async (userId, page = 1, limit = 20) => {
  const take = Math.min(limit, 100);
  const skip = (page - 1) * take;
  const [items, total] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.transaction.count({ where: { userId } }),
  ]);
  return {
    items: items.map(serializeTransaction),
    pagination: { page, limit: take, total },
  };
};

const getTransactionById = async (userId, transactionId) => {
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, userId },
  });
  if (!transaction) {
    throw notFound("Transaction not found");
  }
  return serializeTransaction(transaction);
};

module.exports = {
  deposit,
  createWithdrawalRequest,
  listTransactions,
  getTransactionById,
};
