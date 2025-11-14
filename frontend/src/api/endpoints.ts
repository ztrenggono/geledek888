import api from './client';
import {
  AnalyticsOverview,
  LotteryDraw,
  LotteryTicket,
  SlotGame,
  SlotSpinResult,
  Transaction,
  UserProfile
} from '../types';

export const getUserProfile = async () => {
  const { data } = await api.get<UserProfile>('/user/profile');
  return data;
};

export const updateUserProfile = async (payload: Partial<UserProfile>) => {
  const { data } = await api.put<UserProfile>('/user/profile', payload);
  return data;
};

export const getBalance = async () => {
  const { data } = await api.get<{ balance: number }>('/user/balance');
  return data;
};

export const getTransactions = async (params?: { page?: number; limit?: number }) => {
  const { data } = await api.get<{ items: Transaction[]; pagination: { total: number } }>('/user/transactions', { params });
  return data;
};

export const submitDeposit = async (payload: { amount: number; method: string; referenceId?: string }) => {
  const { data } = await api.post<Transaction>('/transaction/deposit', payload);
  return data;
};

export const submitWithdrawal = async (payload: { amount: number; method: string; notes?: string }) => {
  const { data } = await api.post('/transaction/withdraw', payload);
  return data;
};

export const getSlotGames = async () => {
  const { data } = await api.get<SlotGame[]>('/slots');
  return data;
};

export const getSlotHistory = async () => {
  const { data } = await api.get<{ id: number; game: string; betAmount: number; winAmount: number; playedAt: string }[]>(
    '/slots/history'
  );
  return data;
};

export const spinSlot = async (gameId: number, betAmount: number) => {
  const { data } = await api.post<SlotSpinResult>(`/slots/${gameId}/spin`, { betAmount });
  return data;
};

export const getLotteryDraws = async () => {
  const { data } = await api.get<LotteryDraw[]>('/lottery/draws');
  return data;
};

export const getLotteryResults = async () => {
  const { data } = await api.get<LotteryDraw[]>('/lottery/results');
  return data;
};

export const purchaseLotteryTicket = async (drawId: number, numbers?: number[]) => {
  const { data } = await api.post('/lottery/draws/' + drawId + '/purchase', numbers ? { selectedNumbers: numbers } : {});
  return data;
};

export const getLotteryTickets = async () => {
  const { data } = await api.get<LotteryTicket[]>('/lottery/tickets');
  return data;
};

export const getAdminOverview = async () => {
  const { data } = await api.get<AnalyticsOverview>('/admin/analytics/overview');
  return data;
};

export const getAdminRevenue = async () => {
  const { data } = await api.get<{ type: string; amount: number }[]>('/admin/analytics/revenue');
  return data;
};

export const getAdminUserAnalytics = async () => {
  const { data } = await api.get<{ active: number; suspended: number; banned: number }>('/admin/analytics/users');
  return data;
};

export const getAdminGameAnalytics = async () => {
  const { data } = await api.get<{ slotGameId: number; name: string; totalWins: number; averageBet: number; spins: number }[]>(
    '/admin/analytics/games'
  );
  return data;
};
