import { useEffect, useState } from 'react';
import SectionHeader from '../components/common/SectionHeader';
import StatCard from '../components/common/StatCard';
import {
  getAdminGameAnalytics,
  getAdminOverview,
  getAdminRevenue,
  getAdminUserAnalytics
} from '../api/endpoints';

const AdminPage = () => {
  const [overview, setOverview] = useState({ activeUsers: 0, activeGames: 0, openDraws: 0, volume: 0 });
  const [revenue, setRevenue] = useState<{ type: string; amount: number }[]>([]);
  const [userStats, setUserStats] = useState({ active: 0, suspended: 0, banned: 0 });
  const [games, setGames] = useState<{ slotGameId: number; name?: string; totalWins: number; averageBet: number; spins: number }[]>([]);

  const load = async () => {
    try {
      const [overviewData, revenueData, userData, gameData] = await Promise.all([
        getAdminOverview(),
        getAdminRevenue(),
        getAdminUserAnalytics(),
        getAdminGameAnalytics()
      ]);
      setOverview(overviewData);
      setRevenue(revenueData);
      setUserStats(userData);
      setGames(gameData);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-8">
      <SectionHeader title="Admin Analytics" description="Real-time insights across users, finances, and games" />
      <div className="grid md:grid-cols-4 gap-4">
        <StatCard label="Active Users" value={overview.activeUsers.toString()} />
        <StatCard label="Active Games" value={overview.activeGames.toString()} />
        <StatCard label="Open Draws" value={overview.openDraws.toString()} />
        <StatCard label="Volume" value={`$${overview.volume.toFixed(2)}`} />
      </div>

      <SectionHeader title="User Health" />
      <div className="grid md:grid-cols-3 gap-4">
        <StatCard label="Active" value={userStats.active.toString()} accent="from-emerald-500/30 to-emerald-500/10" />
        <StatCard label="Suspended" value={userStats.suspended.toString()} accent="from-amber-500/30 to-amber-500/10" />
        <StatCard label="Banned" value={userStats.banned.toString()} accent="from-rose-500/30 to-rose-500/10" />
      </div>

      <SectionHeader title="Revenue Mix" description="Deposit vs Withdrawal volumes" />
      <div className="grid md:grid-cols-2 gap-4">
        {revenue.map((entry) => (
          <div key={entry.type} className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60">
            <p className="text-sm text-slate-400 uppercase">{entry.type}</p>
            <p className="text-2xl font-semibold text-white">${entry.amount.toFixed(2)}</p>
          </div>
        ))}
      </div>

      <SectionHeader title="Top Slot Performance" />
      <div className="space-y-3">
        {games.map((game) => (
          <div key={game.slotGameId} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4 flex items-center justify-between">
            <div>
              <p className="font-semibold">{game.name || 'Slot #' + game.slotGameId}</p>
              <p className="text-xs text-slate-400">{game.spins} spins</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-300">Avg Bet ${game.averageBet.toFixed(2)}</p>
              <p className="text-lg font-semibold text-emerald-400">Wins ${game.totalWins.toFixed(2)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminPage;
