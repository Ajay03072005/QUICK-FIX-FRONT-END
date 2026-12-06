import React from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Wrench,
  IndianRupee,
  FileText,
  Users,
  LifeBuoy,
  TrendingUp,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { StatCard } from '../ui/UiPrimitives';

export default function AdminOverview({
  bookings = [],
  providers = [],
  services = [],
  ledgerEntries = [],
  auditLogs = [],
  applications = [],
  tickets = [],
  customers = [],
  onSelectTab,
}) {
  const totalVolume = ledgerEntries.reduce((sum, e) => sum + (Number(e?.amount) || 0), 0);
  const completedBookings = bookings.filter(
    (b) => String(b.bookingStatus || b.status).toUpperCase() === 'COMPLETED'
  );
  const bookingRevenue = completedBookings.reduce((sum, b) => sum + (Number(b.totalAmount || b.totalPrice) || 0), 0);
  const pendingVerifications = providers.filter((p) => !p?.verified || p?.verificationStatus === 'PENDING').length;
  const pendingApps = applications.filter((a) => String(a?.status).toUpperCase() === 'PENDING').length;
  const openTickets = tickets.filter((t) => String(t?.status).toUpperCase() !== 'RESOLVED').length;

  // Booking status distribution chart data
  const statusBuckets = [
    {
      label: 'Completed',
      count: completedBookings.length,
      color: 'bg-[#16A34A]',
    },
    {
      label: 'Active / Confirmed',
      count: bookings.filter((b) =>
        ['CONFIRMED', 'PROVIDER_ACCEPTED', 'PROVIDER_EN_ROUTE', 'IN_PROGRESS'].includes(
          String(b.bookingStatus || b.status).toUpperCase()
        )
      ).length,
      color: 'bg-[#2563EB]',
    },
    {
      label: 'Pending / Waiting',
      count: bookings.filter((b) =>
        ['PENDING', 'WAITING_FOR_PROVIDER', 'WAITING_ACCEPTANCE'].includes(
          String(b.bookingStatus || b.status).toUpperCase()
        )
      ).length,
      color: 'bg-[#F59E0B]',
    },
    {
      label: 'Cancelled / Rejected',
      count: bookings.filter((b) =>
        ['CANCELLED', 'CUSTOMER_CANCELLED', 'PROVIDER_CANCELLED', 'REJECTED'].includes(
          String(b.bookingStatus || b.status).toUpperCase()
        )
      ).length,
      color: 'bg-[#DC2626]',
    },
  ];
  const maxBucket = Math.max(1, ...statusBuckets.map((b) => b.count));

  // Pricing model mix
  const pricingCounts = ['FIXED', 'OPTIONS', 'PER_UNIT', 'HOURLY', 'PACKAGE', 'QUOTATION'].map(
    (model) => ({
      model,
      count: services.filter((s) => (s.pricingModel || 'FIXED') === model).length,
    })
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Platform Bookings"
          value={bookings.length}
          hint={`${completedBookings.length} completed orders`}
          icon={CalendarCheck}
          accent="blue"
          onClick={() => onSelectTab('bookings')}
        />
        <StatCard
          label="Providers & KYC"
          value={providers.length}
          hint={`${pendingVerifications} awaiting verification`}
          icon={Wrench}
          accent="amber"
          onClick={() => onSelectTab('providers')}
        />
        <StatCard
          label="Revenue & Ledger"
          value={`₹${(totalVolume || bookingRevenue).toLocaleString('en-IN')}`}
          hint={`${ledgerEntries.length} ledger postings`}
          icon={IndianRupee}
          accent="green"
          onClick={() => onSelectTab('finance')}
        />
        <StatCard
          label="Support & Customers"
          value={`${customers.length} Users`}
          hint={`${openTickets} open support tickets`}
          icon={Users}
          accent="navy"
          onClick={() => onSelectTab('customers')}
        />
      </div>

      {/* Analytics Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Booking Fulfillment Breakdown */}
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#2563EB]" /> Booking Fulfillment Overview
              </h2>
              <p className="text-[11px] text-[#64748B]">Live distribution across lifecycle stages</p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('bookings')}
              className="text-xs font-bold text-[#2563EB] hover:underline"
            >
              Inspect Bookings →
            </button>
          </div>

          <div className="space-y-4">
            {statusBuckets.map((bucket) => {
              const pct = Math.round((bucket.count / maxBucket) * 100);
              return (
                <div key={bucket.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-[#0F172A]">{bucket.label}</span>
                    <span className="text-[#64748B] tabular-nums">{bucket.count} orders</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#F8FAFC] border border-slate-200/60 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${bucket.color}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Catalogue & Operations Queue */}
        <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-extrabold text-[#0F172A]">Action Queues & Pricing Mix</h2>
            <span className="text-[11px] font-bold text-[#64748B]">{services.length} services</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <button
              type="button"
              onClick={() => onSelectTab('applications')}
              className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-left hover:bg-amber-50 transition"
            >
              <span className="text-[10px] font-bold uppercase text-amber-800 block">Trade Applications</span>
              <span className="text-xl font-extrabold text-[#0F172A] tabular-nums">{pendingApps}</span>
              <span className="text-[11px] text-amber-700 block mt-0.5">Pending review</span>
            </button>

            <Link
              to="/support"
              className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-left hover:bg-blue-50 transition block"
            >
              <span className="text-[10px] font-bold uppercase text-[#2563EB] block">Support Desk</span>
              <span className="text-xl font-extrabold text-[#0F172A] tabular-nums">{openTickets}</span>
              <span className="text-[11px] text-[#2563EB] inline-flex items-center gap-1 mt-0.5 font-semibold">
                <LifeBuoy className="w-3 h-3" /> Open Desk
              </span>
            </Link>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">
              Catalogue Pricing Distribution
            </span>
            <div className="flex flex-wrap gap-2">
              {pricingCounts.map((item) => (
                <span
                  key={item.model}
                  className="px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-slate-200 text-[11px] font-bold text-[#0F172A] tabular-nums"
                >
                  {item.model}: {item.count}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Activity & Pending Approvals */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#2563EB]" /> Recent System Audit Events
            </h3>
            <button
              type="button"
              onClick={() => onSelectTab('audit')}
              className="text-xs font-bold text-[#2563EB] hover:underline"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {auditLogs.slice(0, 5).map((log, i) => (
              <div key={log.id || i} className="py-3 text-xs">
                <div className="flex justify-between font-bold text-[#0F172A]">
                  <span>
                    {log.actor} • {log.action}
                  </span>
                  <span className="text-[#64748B] font-normal">
                    {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'Recent'}
                  </span>
                </div>
                <p className="mt-0.5 text-[#64748B]">
                  {log.reason || `Target: ${log.targetType} (${log.targetId})`}
                </p>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <p className="py-6 text-center text-xs text-[#64748B]">No administrative events logged yet.</p>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#F59E0B]" /> Provider Verification Queue
            </h3>
            <button
              type="button"
              onClick={() => onSelectTab('providers')}
              className="text-xs font-bold text-[#2563EB] hover:underline"
            >
              Manage Queue
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {providers
              .filter((p) => !p.verified)
              .slice(0, 5)
              .map((prov) => (
                <div key={prov.uniqueId || prov.id} className="flex items-center justify-between py-3 text-xs">
                  <div>
                    <div className="font-extrabold text-[#0F172A]">{prov.name || prov.businessName}</div>
                    <div className="text-[#64748B]">
                      {prov.email} • ID: {prov.uniqueId}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTab('providers')}
                    className="rounded-xl bg-blue-50 px-3 py-1.5 font-bold text-[#2563EB] hover:bg-blue-100 transition inline-flex items-center gap-1"
                  >
                    Review <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            {providers.filter((p) => !p.verified).length === 0 && (
              <p className="py-6 text-center text-xs text-[#64748B]">All registered providers verified.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
