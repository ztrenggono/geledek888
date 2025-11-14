export type UserRole = "user" | "admin";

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
  type: "deposit" | "withdrawal" | "bet" | "win" | "refund" | "adjustment";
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
  currency?: string;
  isActive?: boolean;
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

export interface FinanceRequest {
  id: number;
  userId: number;
  type: "deposit" | "withdrawal";
  amount: number;
  method: string;
  referenceId?: string | null;
  status: "pending" | "approved" | "rejected";
  approvalStage: "none" | "stage_one" | "stage_two";
  requiredApprovals: number;
  thresholdAmount?: number | null;
  firstApproverId?: number | null;
  secondApproverId?: number | null;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  user?: {
    id: number;
    username: string;
    email: string;
  } | null;
}

export interface JackpotPool {
  id: number;
  name: string;
  scope: "per_slot" | "global";
  slotGameId?: number | null;
  currentAmount: number;
  baseAmount: number;
  capAmount?: number | null;
  incrementRule?: Record<string, unknown> | null;
  lastResetAt?: string | null;
  slotGame?: {
    id: number;
    name: string;
  } | null;
}

export interface ControlCenterSnapshot {
  stats: {
    activeUsers: number;
    pendingFinance: number;
    openDraws: number;
  };
  users: Array<{
    id: number;
    username: string;
    email: string;
    status: string;
    role: string;
    createdAt: string;
  }>;
  slotGames: SlotGame[];
  draws: LotteryDraw[];
  finance: {
    deposits: FinanceRequest[];
    withdrawals: FinanceRequest[];
  };
  jackpots: JackpotPool[];
}
