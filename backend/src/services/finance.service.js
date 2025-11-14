const { Prisma } = require("@prisma/client");
const prisma = require("../lib/prisma");
const { serializeFinanceRequest } = require("../utils/serializers");
const { badRequest, notFound } = require("../utils/errors");

const baseInclude = {
  user: { select: { id: true, username: true, email: true } },
  transaction: true,
};

const formatRequest = (request) => {
  if (!request) return null;
  return {
    ...serializeFinanceRequest(request),
    user: request.user,
  };
};

const listRequests = async ({ type, status, limit = 25 }) => {
  const where = {};
  if (type) {
    where.type = type;
  }
  if (status) {
    where.status = status;
  }
  const requests = await prisma.financeRequest.findMany({
    where,
    include: baseInclude,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return requests.map(formatRequest);
};

const getRequest = async (id) => {
  const request = await prisma.financeRequest.findUnique({
    where: { id },
    include: baseInclude,
  });
  if (!request) {
    throw notFound("Finance request not found");
  }
  return request;
};

const finalizeDeposit = async (tx, request, adminId, note, referenceId) => {
  const user = await tx.user.findUnique({
    where: { id: request.userId },
    select: { balance: true },
  });
  const balanceBefore = user.balance;
  const balanceAfter = balanceBefore.add(request.amount);
  await tx.user.update({
    where: { id: request.userId },
    data: { balance: balanceAfter },
  });
  const transaction = await tx.transaction.create({
    data: {
      userId: request.userId,
      type: "deposit",
      amount: request.amount,
      balanceBefore,
      balanceAfter,
      status: "completed",
      paymentMethod: request.method,
      referenceId: referenceId || request.referenceId,
      description: "Admin approved deposit",
    },
  });
  const updated = await tx.financeRequest.update({
    where: { id: request.id },
    data: {
      status: "approved",
      approvalStage: "stage_two",
      firstApproverId: request.firstApproverId || adminId,
      secondApproverId:
        request.requiredApprovals === 2 ? adminId : request.secondApproverId,
      reviewNote: note,
      reviewedAt: new Date(),
      referenceId: referenceId || request.referenceId,
      transactionId: transaction.id,
    },
    include: baseInclude,
  });
  return updated;
};

const finalizeWithdrawal = async (tx, request, adminId, note, referenceId) => {
  if (!request.transactionId) {
    throw badRequest("Withdrawal transaction missing reference");
  }
  await tx.transaction.update({
    where: { id: request.transactionId },
    data: {
      status: "completed",
      referenceId: referenceId || request.referenceId,
    },
  });
  const updated = await tx.financeRequest.update({
    where: { id: request.id },
    data: {
      status: "approved",
      approvalStage: "stage_two",
      firstApproverId: request.firstApproverId || adminId,
      secondApproverId:
        request.requiredApprovals === 2 ? adminId : request.secondApproverId,
      reviewNote: note,
      reviewedAt: new Date(),
      referenceId: referenceId || request.referenceId,
    },
    include: baseInclude,
  });
  return updated;
};

const refundWithdrawal = async (tx, request, adminId, note) => {
  const user = await tx.user.findUnique({
    where: { id: request.userId },
    select: { balance: true },
  });
  const balanceBefore = user.balance;
  const balanceAfter = balanceBefore.add(request.amount);
  await tx.user.update({
    where: { id: request.userId },
    data: { balance: balanceAfter },
  });
  await tx.transaction.create({
    data: {
      userId: request.userId,
      type: "refund",
      amount: request.amount,
      balanceBefore,
      balanceAfter,
      status: "completed",
      description: `Withdrawal rejected: ${note || "No reason provided"}`,
    },
  });
  if (request.transactionId) {
    await tx.transaction.update({
      where: { id: request.transactionId },
      data: { status: "failed" },
    });
  }
  const updated = await tx.financeRequest.update({
    where: { id: request.id },
    data: {
      status: "rejected",
      approvalStage: "stage_two",
      firstApproverId: request.firstApproverId || adminId,
      secondApproverId:
        request.requiredApprovals === 2
          ? adminId
          : request.secondApproverId || null,
      reviewNote: note,
      reviewedAt: new Date(),
    },
    include: baseInclude,
  });
  return updated;
};

const reviewRequest = async (
  adminId,
  requestId,
  { decision, note, referenceId, expectedType },
) => {
  const request = await getRequest(requestId);
  if (expectedType && request.type !== expectedType) {
    throw badRequest(`Request must be of type ${expectedType}`);
  }
  if (request.status !== "pending" && decision !== "info") {
    throw badRequest("Request already processed");
  }
  if (decision === "approve") {
    if (
      request.requiredApprovals === 2 &&
      !request.firstApproverId &&
      request.approvalStage === "none"
    ) {
      const staged = await prisma.financeRequest.update({
        where: { id: request.id },
        data: {
          approvalStage: "stage_one",
          firstApproverId: adminId,
          reviewNote: note,
        },
        include: baseInclude,
      });
      return formatRequest(staged);
    }
    if (
      request.requiredApprovals === 2 &&
      request.firstApproverId === adminId
    ) {
      throw badRequest("A different admin must perform the second approval");
    }
    const result = await prisma.$transaction((tx) => {
      if (request.type === "deposit") {
        return finalizeDeposit(tx, request, adminId, note, referenceId);
      }
      return finalizeWithdrawal(tx, request, adminId, note, referenceId);
    });
    return formatRequest(result);
  }
  if (decision === "reject") {
    const result = await prisma.$transaction((tx) => {
      if (request.type === "withdrawal") {
        return refundWithdrawal(tx, request, adminId, note);
      }
      return tx.financeRequest.update({
        where: { id: request.id },
        data: {
          status: "rejected",
          approvalStage: "stage_two",
          firstApproverId: request.firstApproverId || adminId,
          secondApproverId:
            request.requiredApprovals === 2 && request.firstApproverId
              ? adminId
              : request.secondApproverId,
          reviewNote: note,
          reviewedAt: new Date(),
        },
        include: baseInclude,
      });
    });
    return formatRequest(result);
  }
  throw badRequest("Unsupported decision");
};

module.exports = {
  listRequests,
  reviewRequest,
  getRequest,
  formatRequest,
};
