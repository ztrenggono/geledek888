export type UserRole = 'user' | 'admin';

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  balance?: number;
  status?: string;
  fullName?: string | null;
  phoneNumber?: string | null;
  emailVerified?: boolean;
  twoFactorEnabled?: boolean;
}

export interface AuthResponse {
  user: UserProfile;
  accessToken: string;
  refreshToken: string;
}

export interface Transaction {
  id: number;
  type: 'deposit' | 'withdrawal' | 'bet' | 'win' | 'refund' | 'adjustment';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  status: string;
  description?: string;
  createdAt: string;
}

export interface SlotGame {
  id: number;
  name: string;
  description?: string | null;
  theme?: string | null;
  rtpPercentage: number;
  minBet: number;
  maxBet: number;
  reels: number;
  paylines: number;
  jackpotAmount: number;
  imageUrl?: string | null;
}

export interface SlotSpinResult {
  result: string[];
  winAmount: number;
  balanceAfter: number;
  isJackpot: boolean;
}

export interface LotteryDraw {
  id: number;
  name: string;
  description?: string | null;
  ticketPrice: number;
  jackpotAmount: number;
  numberRangeMin: number;
  numberRangeMax: number;
  numbersToPick: number;
  drawDate: string;
  status: string;
  winningNumbers?: number[];
}

export interface LotteryTicket {
  id: number;
  ticketNumber: string;
  selectedNumbers: number[];
  winningAmount: number;
  matchedNumbers: number;
  status: string;
  draw?: LotteryDraw | null;
}

export interface AnalyticsOverview {
  activeUsers: number;
  activeGames: number;
  openDraws: number;
  volume: number;
}
