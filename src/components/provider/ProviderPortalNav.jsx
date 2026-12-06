import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Wrench,
  LayoutDashboard,
  ClipboardList,
  Navigation,
  Layers,
  Clock,
  CheckCircle2,
  UserCheck,
  LogOut,
  Menu,
  X,
  Bell,
  Home,
} from 'lucide-react';

export default function ProviderPortalNav() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/provider/login');
  };

  const navItems = [
    { name: 'Overview', path: '/provider/dashboard', icon: LayoutDashboard },
    { name: 'Requests', path: '/provider/booking-requests', icon: ClipboardList },
    { name: 'Active Job', path: '/provider/active-service', icon: Navigation },
    { name: 'My Services', path: '/provider/services', icon: Layers },
    { name: 'Discover', path: '/provider/services/discover', icon: Wrench },
    { name: 'Schedule', path: '/provider/availability', icon: Clock },
    { name: 'History', path: '/provider/history', icon: CheckCircle2 },
    { name: 'Profile', path: '/provider/profile', icon: UserCheck },
  ];

  const isActive = (path) => {
    if (path === '/provider/services') return location.pathname === '/provider/services';
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#14213D] text-white border-b border-white/10 shadow-sm">
      <div className="container mx-auto px-4 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <Link to="/provider/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center shadow-sm">
              <Wrench className="w-4 h-4 text-[#F59E0B]" />
            </div>
            <div>
              <span className="font-extrabold text-sm sm:text-base tracking-tight block leading-none font-display">
                Quick<span className="text-[#60A5FA]">-Fix</span>{' '}
                <span className="text-[11px] font-bold text-[#F59E0B] uppercase ml-0.5">Partner</span>
              </span>
              <span className="text-[10px] text-slate-400 font-medium hidden sm:block">
                Technician Operations Hub
              </span>
            </div>
          </Link>
        </div>

        <nav className="hidden xl:flex items-center gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/provider/notifications"
            className="p-2 rounded-xl bg-white/8 hover:bg-white/15 text-slate-200 transition relative"
            title="Provider Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
          </Link>

          <Link
            to="/"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-semibold text-slate-200 transition"
            title="Public Home"
          >
            <Home className="w-3.5 h-3.5" /> Site
          </Link>

          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-white/15">
            <div className="w-7 h-7 rounded-lg bg-[#2563EB] flex items-center justify-center text-xs font-bold">
              {(user?.providerName || user?.name || 'P').charAt(0).toUpperCase()}
            </div>
            <span className="text-xs font-bold text-slate-100 max-w-[110px] truncate">
              {user?.providerName || user?.name || 'Partner'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-red-200 hover:text-white bg-red-500/15 hover:bg-red-500/30 border border-red-400/20 px-3 py-1.5 rounded-xl transition"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 rounded-xl bg-white/10 text-white"
            aria-label="Toggle Partner Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#14213D] border-t border-white/10 px-4 py-4 space-y-2 animate-dropdown-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold ${
                    active ? 'bg-[#2563EB] text-white' : 'text-slate-200 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>
          <div className="pt-2 border-t border-white/10 flex gap-2">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 py-2 text-center text-xs font-bold rounded-xl bg-white/10 text-white"
            >
              Public Home
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 py-2 text-center text-xs font-bold rounded-xl bg-red-500/25 text-red-100"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
