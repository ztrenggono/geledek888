import { useState } from 'react';

interface Props {
  onSubmit: (payload: { amount: number; method: string; notes?: string }) => Promise<void>;
}

const WithdrawForm = ({ onSubmit }: Props) => {
  const [amount, setAmount] = useState('25');
  const [method, setMethod] = useState('bank');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit({ amount: Number(amount), method, notes });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label className="text-sm text-slate-400">Amount</label>
        <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min="1" step="0.01" required />
      </div>
      <div>
        <label className="text-sm text-slate-400">Method</label>
        <select value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="bank">Bank Transfer</option>
          <option value="ewallet">E-Wallet</option>
          <option value="crypto">Crypto</option>
        </select>
      </div>
      <div>
        <label className="text-sm text-slate-400">Notes</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold"
      >
        {loading ? 'Submitting...' : 'Request Withdrawal'}
      </button>
    </form>
  );
};

export default WithdrawForm;
