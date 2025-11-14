import { SlotGame } from '../../types';

interface Props {
  game: SlotGame;
  onSpin: (gameId: number, bet: number) => void;
}

const SlotCard = ({ game, onSpin }: Props) => {
  const handleSpin = () => {
    onSpin(game.id, game.minBet);
  };

  return (
    <div className="p-4 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">{game.name}</h3>
          <p className="text-sm text-slate-400">RTP {game.rtpPercentage}% · {game.paylines} paylines</p>
        </div>
        <p className="text-sm text-slate-400">Bet {game.minBet} - {game.maxBet}</p>
      </div>
      <button
        onClick={handleSpin}
        className="w-full py-2 rounded-xl bg-brand-600 hover:bg-brand-500 font-semibold text-sm"
      >
        Spin {game.minBet.toFixed(2)}
      </button>
    </div>
  );
};

export default SlotCard;
