import api from "./client";
import {
  AnalyticsOverview,
  ControlCenterSnapshot,
  FinanceRequest,
  JackpotPool,
  LotteryDraw,
  LotteryTicket,
  SlotGame,
  SlotSpinResult,
  Transaction,
  UserProfile,
} from "../types";

export const getUserProfile = async () => {
  const { data } = await api.get<UserProfile>("/user/profile");
  return data;
};

export const updateUserProfile = async (payload: Partial<UserProfile>) => {
  const { data } = await api.put<UserProfile>("/user/profile", payload);
  return data;
};

export const getBalance = async () => {
  const { data } = await api.get<{ balance: number }>("/user/balance");
  return data;
};

export const getTransactions = async (params?: {
  page?: number;
  limit?: number;
}) => {
  const { data } = await api.get<{
    items: Transaction[];
    pagination: { total: number };
  }>("/user/transactions", { params });
  return data;
};

export const submitDeposit = async (payload: {
  amount: number;
  method: string;
  referenceId?: string;
}) => {
  const { data } = await api.post<Transaction>("/transaction/deposit", payload);
  return data;
};

export const submitWithdrawal = async (payload: {
  amount: number;
  method: string;
  notes?: string;
}) => {
  const { data } = await api.post("/transaction/withdraw", payload);
  return data;
};

export const getSlotGames = async () => {
  const { data } = await api.get<SlotGame[]>("/slots");
  return data;
};

export const getSlotHistory = async () => {
  const { data } =
    await api.get<
      {
        id: number;
        game: string;
        betAmount: number;
        winAmount: number;
        playedAt: string;
      }[]
    >("/slots/history");
  return data;
};

export const spinSlot = async (gameId: number, betAmount: number) => {
  const { data } = await api.post<SlotSpinResult>(`/slots/${gameId}/spin`, {
    betAmount,
  });
  return data;
};

export const getLotteryDraws = async () => {
  const { data } = await api.get<LotteryDraw[]>("/lottery/draws");
  return data;
};

export const getLotteryResults = async () => {
  const { data } = await api.get<LotteryDraw[]>("/lottery/results");
  return data;
};

export const purchaseLotteryTicket = async (
  drawId: number,
  numbers?: number[],
) => {
  const { data } = await api.post(
    "/lottery/draws/" + drawId + "/purchase",
    numbers ? { selectedNumbers: numbers } : {},
  );
  return data;
};

export const getLotteryTickets = async () => {
  const { data } = await api.get<LotteryTicket[]>("/lottery/tickets");
  return data;
};

export const getAdminOverview = async () => {
  const { data } = await api.get<AnalyticsOverview>(
    "/admin/analytics/overview",
  );
  return data;
};

export const getAdminRevenue = async () => {
  const { data } = await api.get<{ type: string; amount: number }[]>(
    "/admin/analytics/revenue",
  );
  return data;
};

export const getAdminUserAnalytics = async () => {
  const { data } = await api.get<{
    active: number;
    suspended: number;
    banned: number;
  }>("/admin/analytics/users");
  return data;
};

export const getAdminGameAnalytics = async () => {
  const { data } = await api.get<
    {
      slotGameId: number;
      name: string;
      totalWins: number;
      averageBet: number;
      spins: number;
    }[]
  >("/admin/analytics/games");
  return data;
};

export const adminUpdateUserStatus = async (
  userId: number,
  payload: { status: string; reason?: string },
) => {
  const { data } = await api.put<UserProfile>(
    `/admin/users/${userId}/status`,
    payload,
  );
  return data;
};

export const adminCreateSlot = async (payload: Partial<SlotGame>) => {
  const { data } = await api.post<SlotGame>("/admin/slots", payload);
  return data;
};

export const adminUpdateSlot = async (
  slotId: number,
  payload: Partial<SlotGame>,
) => {
  const { data } = await api.put<SlotGame>(`/admin/slots/${slotId}`, payload);
  return data;
};

export const adminDeleteSlot = async (slotId: number) => {
  await api.delete(`/admin/slots/${slotId}`);
};

export const adminToggleSlot = async (slotId: number, isActive: boolean) => {
  const { data } = await api.put<SlotGame>(`/admin/slots/${slotId}/toggle`, {
    isActive,
  });
  return data;
};

export const adminExecuteDraw = async (drawId: number) => {
  const { data } = await api.post<{
    winningNumbers: number[];
    winners: number;
  }>(`/admin/lottery/draws/${drawId}/execute`);
  return data;
};

export const adminPublishDraw = async (drawId: number) => {
  const { data } = await api.post<LotteryDraw>(
    `/admin/lottery/draws/${drawId}/publish`,
  );
  return data;
};

export const getControlCenterSnapshot = async () => {
  const { data } = await api.get<ControlCenterSnapshot>(
    "/admin/control-center/snapshot",
  );
  return data;
};

export const getControlCenterFinance = async () => {
  const { data } = await api.get<{
    deposits: FinanceRequest[];
    withdrawals: FinanceRequest[];
  }>("/admin/control-center/finance");
  return data;
};

export const decideFinanceRequest = async (
  requestId: number,
  payload: {
    decision: "approve" | "reject";
    type: "deposit" | "withdrawal";
    note?: string;
    referenceId?: string;
  },
) => {
  const { data } = await api.post<FinanceRequest>(
    `/admin/control-center/finance/${requestId}/decision`,
    payload,
  );
  return data;
};

export const listJackpots = async () => {
  const { data } = await api.get<JackpotPool[]>(
    "/admin/control-center/jackpots",
  );
  return data;
};

export const saveJackpot = async (payload: Partial<JackpotPool>) => {
  const { data } = await api.post<JackpotPool>(
    "/admin/control-center/jackpots",
    payload,
  );
  return data;
};

export const resetJackpot = async (jackpotId: number, amount?: number) => {
  const { data } = await api.post<JackpotPool>(
    `/admin/control-center/jackpots/${jackpotId}/reset`,
    amount !== undefined ? { amount } : {},
  );
  return data;
};
