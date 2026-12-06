import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCity } from '../../context/CityContext';
import {
  MapPin,
  Wrench,
  Menu,
  X,
  LogOut,
  ChevronDown,
  Bell,
  LayoutDashboard,
  ShieldCheck,
  Headphones,
} from 'lucide-react';

export default function Header() {
  const { isAuthenticated, userRole, user, logout } = useAuth();
  const { currentCity, cities, selectCity } = useCity();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    navigate('/');
  };

  const isCustomer = userRole === 'CUSTOMER';
  const isProvider = userRole === 'PROVIDER';
  const isAdmin = userRole === 'ADMIN';
  const isSupport = userRole === 'SUPPORT';

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'All Services', path: '/services' },
    { name: 'Find Nearby', path: '/find-nearby' },
    { name: 'How It Works', path: '/#how-it-works' },
    ...(isAuthenticated && isCustomer ? [{ name: 'My Bookings', path: '/customer/bookings' }] : []),
    ...(isAuthenticated && isProvider ? [{ name: 'Provider Hub', path: '/provider/dashboard' }] : []),
    ...(isAuthenticated && isAdmin ? [{ name: 'Admin Console', path: '/admin' }] : []),
    ...(isAuthenticated && (isSupport || isAdmin) ? [{ name: 'Support Desk', path: '/support' }] : []),
  ];

  const isLinkActive = (path) => {
    if (path === '/') return location.pathname === '/';
    if (path.startsWith('/#')) return false;
    return location.pathname.startsWith(path);
  };

  const displayName = user?.name || user?.providerName || user?.firstName || 'Account';
  const avatarLetter = displayName.charAt(0).toUpperCase();

  const portalDashboardPath = isProvider
    ? '/provider/dashboard'
    : isAdmin
    ? '/admin'
    : isSupport
    ? '/support'
    : '/customer/dashboard';

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="container mx-auto px-4 lg:px-8 h-[68px] flex items-center justify-between gap-3">
        {/* Left: Brand + City Location */}
        <div className="flex items-center gap-4 lg:gap-6 min-w-0">
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-10 h-10 rounded-xl bg-[#14213D] text-white flex items-center justify-center shadow-sm group-hover:bg-[#2563EB] transition-colors duration-200">
              <Wrench className="w-5 h-5 text-[#F59E0B]" />
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-extrabold tracking-tight text-[#14213D] leading-none font-display">
                Quick<span className="text-[#2563EB]">-Fix</span>
              </span>
              <span className="text-[10px] font-semibold tracking-wider text-[#64748B] uppercase mt-0.5 hidden sm:block">
                Verified Local Pros
              </span>
            </div>
          </Link>

          {/* City Location Selector */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => {
                setCityMenuOpen(!cityMenuOpen);
                setUserMenuOpen(false);
              }}
              className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] bg-[#F8FAFC] hover:bg-slate-100 px-3 py-2 rounded-xl border border-slate-200 transition"
            >
              <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
              <span className="max-w-[130px] truncate">{currentCity}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#64748B] transition-transform duration-150 ${
                  cityMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {cityMenuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setCityMenuOpen(false)} />
                <div className="absolute left-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-1.5 z-20 animate-dropdown-in">
                  <div className="px-3 py-1.5 text-[10px] font-bold text-[#64748B] uppercase tracking-wider">
                    Service Area
                  </div>
                  {cities.map((city) => {
                    const selected = city.name === currentCity;
                    return (
                      <button
                        key={city.name}
                        type="button"
                        onClick={() => {
                          selectCity(city);
                          setCityMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs rounded-xl flex items-center justify-between transition ${
                          selected
                            ? 'font-bold text-[#2563EB] bg-blue-50/80'
                            : 'font-medium text-[#0F172A] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <span>{city.name}</span>
                        {selected && <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Center Navigation */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => {
            const active = isLinkActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`px-3.5 py-2 rounded-xl text-[13px] font-semibold transition ${
                  active
                    ? 'bg-[#14213D]/6 text-[#14213D] font-bold'
                    : 'text-[#64748B] hover:text-[#14213D] hover:bg-[#F8FAFC]'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5">
          {isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-2.5">
              {(isCustomer || isProvider) && (
                <Link
                  to={isCustomer ? '/customer/notifications' : '/provider/notifications'}
                  className="p-2 rounded-xl border border-slate-200 bg-white text-[#64748B] hover:text-[#14213D] hover:bg-[#F8FAFC] transition relative"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#F59E0B]" />
                </Link>
              )}

              <Link
                to={portalDashboardPath}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14213D] bg-[#F8FAFC] hover:bg-slate-100 border border-slate-200 px-3 py-2 rounded-xl transition"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Dashboard</span>
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(!userMenuOpen);
                    setCityMenuOpen(false);
                  }}
                  className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-slate-200 bg-white hover:bg-[#F8FAFC] transition"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#14213D] text-white flex items-center justify-center text-xs font-bold">
                    {avatarLetter}
                  </div>
                  <div className="hidden xl:block text-left">
                    <span className="block text-xs font-bold text-[#0F172A] leading-tight max-w-[110px] truncate">
                      {displayName}
                    </span>
                    <span className="block text-[10px] font-semibold text-[#64748B] uppercase leading-tight">
                      {userRole}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
                </button>

                {userMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-1.5 z-20 animate-dropdown-in">
                      <div className="px-3 py-2 border-b border-slate-100 mb-1">
                        <p className="text-xs font-bold text-[#0F172A] truncate">{displayName}</p>
                        <p className="text-[11px] text-[#64748B] truncate">{user?.email || userRole}</p>
                      </div>

                      {isCustomer && (
                        <>
                          <Link
                            to="/customer/profile"
                            onClick={() => setUserMenuOpen(false)}
                            className="block px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl"
                          >
                            My Profile
                          </Link>
                          <Link
                            to="/customer/addresses"
                            onClick={() => setUserMenuOpen(false)}
                            className="block px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl"
                          >
                            Saved Addresses
                          </Link>
                          <Link
                            to="/customer/reviews"
                            onClick={() => setUserMenuOpen(false)}
                            className="block px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl"
                          >
                            My Reviews
                          </Link>
                        </>
                      )}

                      {isProvider && (
                        <>
                          <Link
                            to="/provider/profile"
                            onClick={() => setUserMenuOpen(false)}
                            className="block px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl"
                          >
                            Provider Profile
                          </Link>
                          <Link
                            to="/provider/services"
                            onClick={() => setUserMenuOpen(false)}
                            className="block px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl"
                          >
                            My Services
                          </Link>
                        </>
                      )}

                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" /> Admin Console
                        </Link>
                      )}

                      {(isSupport || isAdmin) && (
                        <Link
                          to="/support"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl"
                        >
                          <Headphones className="w-3.5 h-3.5 text-[#2563EB]" /> Support Desk
                        </Link>
                      )}

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full mt-1 pt-2 border-t border-slate-100 text-left px-3 py-2 text-xs font-bold text-[#DC2626] hover:bg-red-50 rounded-xl flex items-center gap-2"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/provider/register"
                className="text-xs font-semibold text-[#64748B] hover:text-[#14213D] px-3 py-2 rounded-xl hover:bg-[#F8FAFC] transition"
              >
                Become a Pro
              </Link>
              <Link
                to="/customer/login"
                className="text-xs font-bold text-[#14213D] hover:bg-[#F8FAFC] px-3.5 py-2 rounded-xl border border-slate-200 transition"
              >
                Sign In
              </Link>
              <Link
                to="/customer/register"
                className="text-xs font-bold text-white bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 rounded-xl shadow-sm transition active:scale-[0.98]"
              >
                Get Started
              </Link>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl text-[#0F172A] hover:bg-[#F8FAFC] border border-slate-200"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-3 shadow-lg animate-dropdown-in">
          {/* City picker mobile */}
          <div className="flex items-center justify-between bg-[#F8FAFC] px-3 py-2.5 rounded-xl border border-slate-200">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
              <MapPin className="w-3.5 h-3.5 text-[#2563EB]" /> City
            </span>
            <select
              value={currentCity}
              onChange={(e) => selectCity(e.target.value)}
              className="bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none"
            >
              {cities.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3.5 py-2.5 text-sm font-semibold rounded-xl transition ${
                  isLinkActive(link.path)
                    ? 'bg-[#14213D]/8 text-[#14213D] font-bold'
                    : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                }`}
              >
                {link.name}
              </Link>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to={portalDashboardPath}
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2.5 px-4 bg-[#14213D] text-white rounded-xl text-center text-xs font-bold"
                >
                  Open {userRole} Dashboard
                </Link>
                {isCustomer && (
                  <Link
                    to="/customer/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full py-2.5 px-4 bg-[#F8FAFC] border border-slate-200 text-[#0F172A] rounded-xl text-center text-xs font-bold"
                  >
                    Profile & Saved Addresses
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 px-4 bg-red-50 text-[#DC2626] rounded-xl text-center text-xs font-bold"
                >
                  Sign Out ({displayName})
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/customer/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 border border-slate-200 rounded-xl text-center text-xs font-bold text-[#14213D]"
                >
                  Sign In
                </Link>
                <Link
                  to="/customer/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-2.5 bg-[#2563EB] text-white rounded-xl text-center text-xs font-bold"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
