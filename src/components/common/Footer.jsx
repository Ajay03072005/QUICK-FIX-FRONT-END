import React from 'react';
import { Link } from 'react-router-dom';
import { Wrench, ShieldCheck, MapPin, Phone, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Footer() {
  const { userRole } = useAuth();

  return (
    <footer className="bg-[#14213D] text-slate-300 border-t border-slate-800/70">
      <div className="container mx-auto px-4 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-white/10">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#F59E0B]">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <span className="text-lg font-extrabold text-white tracking-tight font-display">
                  Quick<span className="text-[#60A5FA]">-Fix</span>
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Home Service Marketplace
                </span>
              </div>
            </Link>
            <p className="text-xs leading-relaxed text-slate-400 max-w-xs">
              Connecting households with background-verified technicians through transparent pricing and real-time arrival tracking.
            </p>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 bg-[#16A34A]/15 border border-[#16A34A]/30 px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" /> 30-Day Service Workmanship Guarantee
            </div>
          </div>

          {/* Customers */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">For Customers</h4>
            <ul className="space-y-2.5 text-xs text-slate-300/90">
              <li>
                <Link to="/services" className="hover:text-white transition">Browse Service Catalogue</Link>
              </li>
              <li>
                <Link to="/find-nearby" className="hover:text-white transition">Find Technicians Nearby</Link>
              </li>
              <li>
                <Link to="/customer/bookings" className="hover:text-white transition">Track Active Bookings</Link>
              </li>
              <li>
                <Link to="/customer/addresses" className="hover:text-white transition">Manage Saved Addresses</Link>
              </li>
            </ul>
          </div>

          {/* Providers & Ops */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">For Service Partners</h4>
            <ul className="space-y-2.5 text-xs text-slate-300/90">
              <li>
                <Link to="/provider/register" className="hover:text-white transition">Join as a Technician</Link>
              </li>
              <li>
                <Link to="/provider/login" className="hover:text-white transition">Partner Portal Login</Link>
              </li>
              <li>
                <Link to="/provider/services/discover" className="hover:text-white transition">Service Onboarding Guidance</Link>
              </li>
              {(userRole === 'SUPPORT' || userRole === 'ADMIN') && (
                <li>
                  <Link to="/support" className="text-[#F59E0B] hover:underline transition">Support Resolution Desk</Link>
                </li>
              )}
              {userRole === 'ADMIN' && (
                <li>
                  <Link to="/admin" className="text-[#60A5FA] hover:underline transition">Admin Console</Link>
                </li>
              )}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">Platform Support</h4>
            <ul className="space-y-2.5 text-xs text-slate-300/90">
              <li className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                <span>Coimbatore • Chennai • Bangalore</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                <span>support@quickfix.local</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>+91 800-100-4400 (24/7 Desk)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
          <p>© {new Date().getFullYear()} Quick-Fix Marketplace Technologies. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link to="/services" className="hover:text-white transition">Pricing Transparency</Link>
            <Link to="/find-nearby" className="hover:text-white transition">Live Coverage</Link>
            <Link to="/forgot-password" className="hover:text-white transition">Account Recovery</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
