import { ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  action?: ReactNode;
}

const SectionHeader = ({ title, description, action }: Props) => (
  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
    <div>
      <h2 className="text-xl font-semibold text-white">{title}</h2>
      {description && <p className="text-sm text-slate-400">{description}</p>}
    </div>
    {action}
  </div>
);

export default SectionHeader;
