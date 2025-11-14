import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import SectionHeader from '../components/common/SectionHeader';
import {
  getLotteryDraws,
  getLotteryResults,
  getLotteryTickets,
  purchaseLotteryTicket
} from '../api/endpoints';
import { LotteryDraw, LotteryTicket } from '../types';

const LotteryPage = () => {
  const [draws, setDraws] = useState<LotteryDraw[]>([]);
  const [tickets, setTickets] = useState<LotteryTicket[]>([]);
  const [results, setResults] = useState<LotteryDraw[]>([]);
  const [customNumbers, setCustomNumbers] = useState<Record<number, string>>({});

  const load = async () => {
    try {
      const [drawList, ticketList, resultList] = await Promise.all([
        getLotteryDraws(),
        getLotteryTickets(),
        getLotteryResults()
      ]);
      setDraws(drawList);
      setTickets(ticketList);
      setResults(resultList);
    } catch (error) {
      toast.error('Unable to load lottery data');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePurchase = async (draw: LotteryDraw) => {
    const raw = customNumbers[draw.id];
    let numbers: number[] | undefined;
    if (raw) {
      numbers = raw
        .split(',')
        .map((num) => Number(num.trim()))
        .filter((num) => !Number.isNaN(num));
    }
    try {
      await purchaseLotteryTicket(draw.id, numbers);
      toast.success('Ticket purchased');
      setCustomNumbers((prev) => ({ ...prev, [draw.id]: '' }));
      load();
    } catch (error) {
      toast.error('Ticket purchase failed');
    }
  };

  return (
    <div className="space-y-8">
      <SectionHeader title="Available Draws" description="Select numbers manually or quick-pick for instant participation" />
      <div className="grid lg:grid-cols-2 gap-4">
        {draws.map((draw) => (
          <div key={draw.id} className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold">{draw.name}</h3>
                <p className="text-sm text-slate-400">Draws {new Date(draw.drawDate).toLocaleString()}</p>
              </div>
              <span className="text-lg font-bold text-amber-400">${draw.jackpotAmount.toLocaleString()}</span>
            </div>
            <p className="text-sm text-slate-400">
              Pick {draw.numbersToPick} numbers between {draw.numberRangeMin}-{draw.numberRangeMax}
            </p>
            <input
              placeholder="e.g. 1,5,12,22,35,48"
              value={customNumbers[draw.id] ?? ''}
              onChange={(e) => setCustomNumbers((prev) => ({ ...prev, [draw.id]: e.target.value }))}
            />
            <button
              onClick={() => handlePurchase(draw)}
              className="w-full py-2 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-slate-900 font-semibold"
            >
              Purchase Ticket
            </button>
          </div>
        ))}
      </div>

      <SectionHeader title="My Tickets" description="Tracking status and potential winnings" />
      <div className="space-y-3">
        {tickets.map((ticket) => (
          <div key={ticket.id} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{ticket.draw?.name}</p>
                <p className="text-xs text-slate-400">#{ticket.ticketNumber}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-400">Numbers: {ticket.selectedNumbers?.join(', ')}</p>
                <p className={`text-lg font-semibold ${ticket.winningAmount ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {ticket.winningAmount ? `Won $${ticket.winningAmount.toFixed(2)}` : ticket.status}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <SectionHeader title="Results" description="Latest winning numbers" />
      <div className="grid md:grid-cols-2 gap-4">
        {results.map((draw) => (
          <div key={draw.id} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <p className="font-semibold">{draw.name}</p>
            <p className="text-sm text-slate-400">Drawn {new Date(draw.drawDate).toLocaleDateString()}</p>
            <div className="flex gap-2 mt-3 flex-wrap">
              {draw.winningNumbers?.map((num) => (
                <span key={num} className="px-3 py-1 rounded-full bg-slate-800 text-amber-300 font-semibold">
                  {num}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LotteryPage;
