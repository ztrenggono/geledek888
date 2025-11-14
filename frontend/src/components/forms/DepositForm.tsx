import { useState } from 'react';

interface Props {
  onSubmit: (payload: { amount: number; method: string; referenceId?: string }) => Promise<void>;
}

const DepositForm = ({ onSubmit }: Props) => {
  const [amount, setAmount] = useState('50');
  const [method, setMethod] = useState('bank');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onSubmit({ amount: Number(amount), method });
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
      <button
        type="submit"
        disabled={loading}
        className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-semibold"
      >
        {loading ? 'Processing...' : 'Deposit'}
      </button>
    </form>
  );
};

export default DepositForm;
