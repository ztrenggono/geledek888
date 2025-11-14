import { useCallback, useEffect, useMemo, useState } from 'react';
import { Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import StatCard from '../components/common/StatCard';
import TransactionTable from '../components/transactions/TransactionTable';
import DepositForm from '../components/forms/DepositForm';
import WithdrawForm from '../components/forms/WithdrawForm';
import SlotCard from '../components/slots/SlotCard';
import LotteryCard from '../components/lottery/LotteryCard';
import {
  getBalance,
  getLotteryDraws,
  getSlotGames,
  getTransactions,
  purchaseLotteryTicket,
  spinSlot,
  submitDeposit,
  submitWithdrawal
} from '../api/endpoints';
import { LotteryDraw, SlotGame, Transaction } from '../types';
import { useSocket } from '../hooks/useSocket';

const DashboardPage = () => {
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [slotGames, setSlotGames] = useState<SlotGame[]>([]);
  const [draws, setDraws] = useState<LotteryDraw[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [balanceRes, txRes, slots, lottery] = await Promise.all([
        getBalance(),
        getTransactions({ limit: 5 }),
        getSlotGames(),
        getLotteryDraws()
      ]);
      setBalance(balanceRes.balance);
      setTransactions(txRes.items);
      setSlotGames(slots);
      setDraws(lottery);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const socketEvents = useCallback(
    (socket: Socket) => {
      socket.on('balance:update', load);
      socket.on('lottery:win', load);
    },
    []
  );

  useSocket(socketEvents);

  const handleDeposit = async (payload: { amount: number; method: string; referenceId?: string }) => {
    try {
      await submitDeposit(payload);
      toast.success('Deposit submitted');
      load();
    } catch (error) {
      toast.error('Deposit failed');
    }
  };

  const handleWithdraw = async (payload: { amount: number; method: string; notes?: string }) => {
    try {
      await submitWithdrawal(payload);
      toast.success('Withdrawal requested');
      load();
    } catch (error) {
      toast.error('Withdrawal failed');
    }
  };

  const handleSpin = async (gameId: number, bet: number) => {
    try {
      const result = await spinSlot(gameId, bet);
      toast.success(result.winAmount > 0 ? `You won ${result.winAmount.toFixed(2)}` : 'Better luck next time');
      load();
    } catch (error) {
      toast.error('Spin failed');
    }
  };

  const handleTicket = async (drawId: number) => {
    try {
      await purchaseLotteryTicket(drawId);
      toast.success('Ticket purchased');
      load();
    } catch (error) {
      toast.error('Unable to purchase ticket');
    }
  };

  const quickStats = useMemo(
    () => [
      { label: 'Available Balance', value: `$${balance.toFixed(2)}` },
      { label: 'Active Draws', value: String(draws.length) },
      { label: 'Slot Games', value: String(slotGames.length) }
    ],
    [balance, draws.length, slotGames.length]
  );

  if (loading) {
    return <p className="text-center text-slate-400">Loading dashboard...</p>;
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-3">
        {quickStats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-semibold text-white">Latest Slot Games</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {slotGames.slice(0, 4).map((game) => (
              <SlotCard key={game.id} game={game} onSpin={handleSpin} />
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 p-4 bg-slate-900/50">
            <h3 className="text-lg font-semibold mb-4">Deposit</h3>
            <DepositForm onSubmit={handleDeposit} />
          </div>
          <div className="rounded-2xl border border-slate-800 p-4 bg-slate-900/50">
            <h3 className="text-lg font-semibold mb-4">Withdraw</h3>
            <WithdrawForm onSubmit={handleWithdraw} />
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-white mb-4">Lottery Draws</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {draws.map((draw) => (
            <LotteryCard key={draw.id} draw={draw} onPurchase={handleTicket} />
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-white mb-4">Recent Transactions</h2>
        <TransactionTable transactions={transactions} />
      </div>
    </div>
  );
};

export default DashboardPage;
