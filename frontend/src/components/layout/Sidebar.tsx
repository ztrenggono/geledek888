import { FC } from 'react';
import { NavLink } from 'react-router-dom';
import { FiHome, FiGrid, FiAward, FiCreditCard, FiShield } from 'react-icons/fi';
import { useAuthStore } from '../../store/authStore';

const links = [
  { label: 'Dashboard', path: '/', icon: FiHome },
  { label: 'Slot Games', path: '/slots', icon: FiGrid },
  { label: 'Lottery', path: '/lottery', icon: FiAward },
  { label: 'Transactions', path: '/transactions', icon: FiCreditCard }
];

const adminLink = { label: 'Admin', path: '/admin', icon: FiShield };

const Sidebar = () => {
  const user = useAuthStore((state) => state.user);
  const AdminIconComponent = adminLink.icon as FC<Record<string, never>>;

  return (
    <aside className="w-full lg:w-64 bg-slate-900/70 border-r border-slate-800 flex flex-col">
      <div className="p-6 border-b border-slate-800">
        <p className="text-xs uppercase tracking-widest text-slate-400">Geledek888</p>
        <p className="text-xl font-semibold text-white">Player Portal</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => {
          const IconComponent = link.icon as FC<Record<string, never>>;
          return (
            <NavLink
              key={link.path}
              to={link.path}
              end={link.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-brand-600/40 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`
              }
            >
              <IconComponent />
              {link.label}
            </NavLink>
          );
        })}
        {user?.role === 'admin' && (
          <NavLink
            to={adminLink.path}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                isActive ? 'bg-brand-600/40 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`
            }
          >
            <AdminIconComponent />
            {adminLink.label}
          </NavLink>
        )}
      </nav>
      <div className="p-4 border-t border-slate-800 text-sm text-slate-400">
        <p>{user?.username}</p>
        <p className="text-xs text-slate-500">{user?.email}</p>
      </div>
    </aside>
  );
};

export default Sidebar;
