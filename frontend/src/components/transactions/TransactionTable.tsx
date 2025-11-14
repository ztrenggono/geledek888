import { Transaction } from '../../types';

interface Props {
  transactions: Transaction[];
}

const statusColor: Record<string, string> = {
  completed: 'text-emerald-400 bg-emerald-400/10',
  pending: 'text-amber-300 bg-amber-400/10',
  failed: 'text-rose-400 bg-rose-400/10'
};

const TransactionTable = ({ transactions }: Props) => (
  <div className="overflow-x-auto rounded-2xl border border-slate-800">
    <table className="min-w-full divide-y divide-slate-800 text-sm">
      <thead className="bg-slate-900/70">
        <tr>
          <th className="px-4 py-3 text-left text-slate-400 font-medium">Date</th>
          <th className="px-4 py-3 text-left text-slate-400 font-medium">Type</th>
          <th className="px-4 py-3 text-left text-slate-400 font-medium">Amount</th>
          <th className="px-4 py-3 text-left text-slate-400 font-medium">Balance</th>
          <th className="px-4 py-3 text-left text-slate-400 font-medium">Status</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-800">
        {transactions.map((tx) => (
          <tr key={tx.id} className="hover:bg-slate-900/40">
            <td className="px-4 py-3 text-slate-300">{new Date(tx.createdAt).toLocaleString()}</td>
            <td className="px-4 py-3 capitalize text-slate-100">{tx.type}</td>
            <td className="px-4 py-3 font-semibold text-white">{tx.amount.toFixed(2)}</td>
            <td className="px-4 py-3 text-slate-300">{tx.balanceAfter.toFixed(2)}</td>
            <td className="px-4 py-3">
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor[tx.status] || 'text-slate-300 bg-slate-700/40'}`}>
                {tx.status}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default TransactionTable;
