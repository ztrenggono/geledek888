import { LotteryDraw } from '../../types';

interface Props {
  draw: LotteryDraw;
  onPurchase: (drawId: number) => void;
}

const LotteryCard = ({ draw, onPurchase }: Props) => (
  <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-3">
    <div className="flex items-center justify-between">
      <div>
        <h3 className="text-lg font-semibold">{draw.name}</h3>
        <p className="text-sm text-slate-400">Draw {new Date(draw.drawDate).toLocaleDateString()}</p>
      </div>
      <span className="text-lg font-bold text-amber-300">${draw.jackpotAmount.toLocaleString()}</span>
    </div>
    <div className="flex items-center justify-between text-sm text-slate-400">
      <p>
        Pick {draw.numbersToPick} numbers ({draw.numberRangeMin}-{draw.numberRangeMax})
      </p>
      <p>Ticket ${draw.ticketPrice.toFixed(2)}</p>
    </div>
    <button
      onClick={() => onPurchase(draw.id)}
      className="w-full py-2 rounded-xl bg-amber-500/90 hover:bg-amber-400 text-slate-900 font-semibold"
    >
      Quick Pick
    </button>
  </div>
);

export default LotteryCard;
