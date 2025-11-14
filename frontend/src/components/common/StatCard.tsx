import { ReactNode } from 'react';

interface Props {
  label: string;
  value: string;
  sublabel?: string;
  icon?: ReactNode;
  accent?: string;
}

const StatCard = ({ label, value, sublabel, icon, accent = 'from-brand-600/40 to-brand-500/20' }: Props) => (
  <div className={`rounded-2xl border border-slate-800 bg-gradient-to-br ${accent} p-5 shadow-lg`}
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-slate-400">{label}</p>
        <p className="text-2xl font-semibold text-white">{value}</p>
      </div>
      <div className="text-brand-300 text-2xl">{icon}</div>
    </div>
    {sublabel && <p className="text-xs text-slate-500 mt-3">{sublabel}</p>}
  </div>
);

export default StatCard;
