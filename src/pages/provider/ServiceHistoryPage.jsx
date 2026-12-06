import React, { useState, useEffect } from 'react';
import { Calendar, IndianRupee, CheckCircle2, Wallet, TrendingUp } from 'lucide-react';
import ProviderPortalNav from '../../components/provider/ProviderPortalNav';
import Footer from '../../components/common/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import { StatCard } from '../../components/ui/UiPrimitives';
import { bookingApi } from '../../api/bookingApi';
import { financeApi } from '../../api/financeApi';
import { useAuth } from '../../context/AuthContext';

export default function ServiceHistoryPage() {
  const [bookings, setBookings] = useState([]);
  const [earnings, setEarnings] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.providerUniqueId) {
      setLoading(false);
      return;
    }
    Promise.all([
      bookingApi.getProviderBookings(user.providerUniqueId).catch(() => []),
      financeApi.getProviderEarnings(user.providerUniqueId).catch(() => []),
      financeApi.getProviderPayouts(user.providerUniqueId).catch(() => []),
    ])
      .then(([bkgs, earns, pays]) => {
        setBookings(Array.isArray(bkgs) ? bkgs : []);
        setEarnings(Array.isArray(earns) ? earns : []);
        setPayouts(Array.isArray(pays) ? pays : []);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const completedBookings = bookings.filter((b) => String(b.status).toUpperCase() === 'COMPLETED');
  const completedFareSum = completedBookings.reduce((sum, b) => sum + (Number(b.totalPrice) || 0), 0);
  const ledgerEarningsSum = earnings.reduce((sum, e) => sum + (Number(e?.amount ?? e?.netAmount) || 0), 0);
  const payoutTotal = payouts.reduce((sum, p) => sum + (Number(p?.amount) || 0), 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <ProviderPortalNav />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6 max-w-5xl animate-fadeIn">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Earnings & Service History</h1>
          <p className="text-xs text-[#64748B]">
            Complete ledger summary, bank settlements, and past service records
          </p>
        </div>

        {/* Earnings Overview KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Completed Revenue"
            value={`₹${(ledgerEarningsSum || completedFareSum).toLocaleString('en-IN')}`}
            hint={`${completedBookings.length} completed services`}
            icon={IndianRupee}
            accent="green"
          />
          <StatCard
            label="Settled Payouts"
            value={`₹${payoutTotal.toLocaleString('en-IN')}`}
            hint={`${payouts.length} bank settlement entries`}
            icon={Wallet}
            accent="blue"
          />
          <StatCard
            label="Total Jobs Logged"
            value={bookings.length}
            hint="All booking records"
            icon={TrendingUp}
            accent="navy"
          />
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-[#64748B]">
            Loading service history...
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={Calendar}
            title="No job history recorded yet"
            description="Completed bookings and earnings payouts will appear here automatically."
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((bkg) => (
              <div
                key={bkg.bookingUniqueId}
                className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-extrabold text-[#0F172A] text-base">{bkg.serviceName}</h2>
                    <StatusBadge status={bkg.status} />
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Customer: <strong className="text-[#0F172A]">{bkg.customerName || 'Customer'}</strong> •{' '}
                    {bkg.customerAddress}
                  </p>
                  <p className="text-[11px] text-[#64748B] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" /> {bkg.bookingDate} at {bkg.bookingTime}
                  </p>
                </div>

                <div className="sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100 shrink-0">
                  <span className="block text-[10px] font-bold text-[#64748B] uppercase">Fare Amount</span>
                  <span className="text-xl font-extrabold text-[#16A34A] tabular-nums">
                    ₹{bkg.totalPrice}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
