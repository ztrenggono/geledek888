import { FC } from 'react';
import { Outlet } from 'react-router-dom';
import { FiBell, FiLogOut } from 'react-icons/fi';
import Sidebar from './Sidebar';
import { useAuthStore } from '../../store/authStore';

const AppLayout = () => {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const BellIcon = FiBell as FC;
  const LogoutIcon = FiLogOut as FC;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
      <div className="flex flex-col lg:flex-row max-w-7xl mx-auto">
        <Sidebar />
        <main className="flex-1 min-h-screen p-6 lg:p-10 space-y-6">
          <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <p className="text-sm text-slate-400">Welcome back</p>
              <h1 className="text-2xl font-semibold">{user?.username ?? 'Player'}</h1>
            </div>
            <div className="flex items-center gap-3">
              <button className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-slate-400 hover:text-white">
                <BellIcon />
              </button>
              <button
                onClick={logout}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-sm font-medium"
              >
                <LogoutIcon />
                Logout
              </button>
            </div>
          </header>
          <section className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-2xl p-4">
            <Outlet />
          </section>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
