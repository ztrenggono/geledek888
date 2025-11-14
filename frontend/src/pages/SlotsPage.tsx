import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import SectionHeader from '../components/common/SectionHeader';
import { getSlotGames, getSlotHistory, spinSlot } from '../api/endpoints';
import { SlotGame } from '../types';

const SlotsPage = () => {
  const [games, setGames] = useState<SlotGame[]>([]);
  const [history, setHistory] = useState<{ id: number; game: string; betAmount: number; winAmount: number; playedAt: string }[]>([]);
  const [bets, setBets] = useState<Record<number, string>>({});

  const load = async () => {
    try {
      const [slotList, recordList] = await Promise.all([getSlotGames(), getSlotHistory()]);
      setGames(slotList);
      setHistory(recordList);
    } catch (error) {
      toast.error('Unable to load slot data');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSpin = async (game: SlotGame) => {
    const bet = Number(bets[game.id] || game.minBet);
    try {
      const result = await spinSlot(game.id, bet);
      toast.success(result.winAmount ? `Won ${result.winAmount.toFixed(2)}` : 'Spin completed');
      load();
    } catch (error) {
      toast.error('Spin failed');
    }
  };

  return (
    <div className="space-y-8">
      <SectionHeader title="Slot Games" description="Choose a game and spin with adjustable bet sizes" />
      <div className="grid md:grid-cols-2 gap-4">
        {games.map((game) => (
          <div key={game.id} className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold">{game.name}</h3>
                <p className="text-sm text-slate-400">{game.rtpPercentage}% RTP · {game.paylines} lines</p>
              </div>
              <span className="text-sm text-slate-400">Bet {game.minBet}-{game.maxBet}</span>
            </div>
            <div>
              <label className="text-xs text-slate-400">Bet Amount</label>
              <input
                type="number"
                min={game.minBet}
                max={game.maxBet}
                step="0.5"
                value={bets[game.id] ?? game.minBet.toString()}
                onChange={(e) => setBets((prev) => ({ ...prev, [game.id]: e.target.value }))}
              />
            </div>
            <button
              onClick={() => handleSpin(game)}
              className="w-full py-2 rounded-xl bg-brand-600 hover:bg-brand-500 font-semibold"
            >
              Spin Now
            </button>
          </div>
        ))}
      </div>

      <SectionHeader title="Recent Spins" description="Instant record of your latest spins" />
      <div className="grid gap-3">
        {history.map((record) => (
          <div key={record.id} className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/40 p-3">
            <div>
              <p className="font-medium text-white">{record.game}</p>
              <p className="text-xs text-slate-400">{new Date(record.playedAt).toLocaleString()}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-300">Bet {record.betAmount.toFixed(2)}</p>
              <p className={`text-lg font-semibold ${record.winAmount > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                {record.winAmount > 0 ? `+${record.winAmount.toFixed(2)}` : 'No win'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SlotsPage;
