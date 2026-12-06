import React from 'react';
import { Link } from 'react-router-dom';
import { Search, CheckCircle, Clock, XCircle, Check, X, Eye } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { getPricingModelMeta } from '../../utils/serviceVisuals';

export function AdminCustomersTab({ customers = [], searchTerm, setSearchTerm }) {
  const filtered = customers.filter(
    (c) =>
      !searchTerm ||
      (c.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.customerUniqueId || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F172A]">Customer Directory</h2>
          <p className="text-xs text-[#64748B]">
            Active customer accounts synchronized from platform bookings ({customers.length})
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#64748B]" />
          <input
            type="text"
            placeholder="Search customer name or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            <tr>
              <th className="p-4">Customer</th>
              <th className="p-4">Customer ID</th>
              <th className="p-4">Total Bookings</th>
              <th className="p-4">Total Spend</th>
              <th className="p-4">Latest Activity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((c) => (
              <tr key={c.customerUniqueId} className="hover:bg-[#F8FAFC] transition">
                <td className="p-4 font-bold text-[#0F172A]">{c.name || 'Customer'}</td>
                <td className="p-4 font-mono text-[#2563EB] font-semibold">{c.customerUniqueId}</td>
                <td className="p-4 font-bold tabular-nums">{c.bookingsCount}</td>
                <td className="p-4 font-extrabold text-[#14213D] tabular-nums">
                  ₹{c.totalSpend.toLocaleString('en-IN')}
                </td>
                <td className="p-4 text-[#64748B]">{c.latestBookingDate || 'Recent'}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan="5" className="p-8 text-center text-[#64748B]">
                  No customer records found matching your query.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminProvidersTab({ providers = [], searchTerm, setSearchTerm, onDocumentStatus }) {
  const filtered = providers.filter(
    (p) =>
      (p.name || p.businessName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.uniqueId || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F172A]">Provider KYC & Verification Queue</h2>
          <p className="text-xs text-[#64748B]">
            Validate trade compliance documents, contact records, and verification status
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#64748B]" />
          <input
            type="text"
            placeholder="Search provider name or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
      </div>

      <div className="grid gap-4">
        {filtered.map((prov) => (
          <div
            key={prov.uniqueId || prov.id}
            className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-base font-extrabold text-[#0F172A]">
                    {prov.name || prov.businessName}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase border ${
                      prov.verified
                        ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {prov.verified ? 'VERIFIED' : 'PENDING REVIEW'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">
                  ID: <strong className="text-[#0F172A] font-mono">{prov.uniqueId}</strong> • Email:{' '}
                  {prov.email} • Phone: {prov.phoneNumber || 'N/A'}
                </p>
              </div>
            </div>

            {prov.documents && prov.documents.length > 0 && (
              <div className="border-t border-slate-100 pt-3">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
                  Compliance Documents
                </h4>
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {prov.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#0F172A]">{doc.documentType || 'Identity Doc'}</span>
                        <span
                          className={`text-[10px] uppercase font-bold ${
                            doc.status === 'APPROVED'
                              ? 'text-[#16A34A]'
                              : doc.status === 'REJECTED'
                              ? 'text-[#DC2626]'
                              : 'text-[#F59E0B]'
                          }`}
                        >
                          {doc.status}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-[#64748B]">
                        {doc.documentUrl || `Doc record #${doc.id}`}
                      </p>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onDocumentStatus(doc.id, 'APPROVED')}
                          className="flex-1 rounded-lg bg-[#16A34A] hover:bg-[#15803D] py-1.5 text-xs font-bold text-white transition"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onDocumentStatus(doc.id, 'REJECTED')}
                          className="flex-1 rounded-lg bg-red-50 border border-red-200 py-1.5 text-xs font-bold text-[#DC2626] hover:bg-red-100 transition"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-xs text-[#64748B]">
            No providers match your search criteria.
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminApplicationsTab({
  applications = [],
  appStatusFilter,
  setAppStatusFilter,
  onApproveApplication,
  onOpenReviewModal,
}) {
  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F172A]">Service Onboarding Applications</h2>
          <p className="text-xs text-[#64748B]">
            Review trade qualifications and approve technicians to offer specific services
          </p>
        </div>

        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
            <button
              type="button"
              key={st}
              onClick={() => setAppStatusFilter(st)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                appStatusFilter === st
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {st === 'ALL' ? 'All' : st}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="p-4">Provider</th>
                <th className="p-4">Service</th>
                <th className="p-4">Experience & Area</th>
                <th className="p-4">Credentials</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications
                .filter((a) => appStatusFilter === 'ALL' || String(a.status).toUpperCase() === appStatusFilter)
                .map((app) => (
                  <tr key={app.uniqueId} className="hover:bg-[#F8FAFC] transition">
                    <td className="p-4">
                      <div className="font-bold text-[#0F172A]">{app.providerName || 'Provider'}</div>
                      <div className="text-[11px] text-[#64748B]">{app.providerPhone || 'No phone'}</div>
                      <div className="text-[10px] text-[#2563EB] font-mono">{app.providerUniqueId}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-[#0F172A]">{app.serviceName}</div>
                      <div className="text-[10px] text-[#64748B] uppercase">{app.serviceType}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-[#0F172A]">
                        {app.experienceYears || 1} Years Exp
                      </div>
                      <div className="text-[11px] text-[#64748B]">Area: {app.serviceArea || 'General'}</div>
                    </td>
                    <td className="p-4 max-w-xs">
                      {app.certifications && (
                        <div className="text-[#0F172A] font-medium truncate">{app.certifications}</div>
                      )}
                      {app.notes && <div className="text-[11px] text-[#64748B] truncate">{app.notes}</div>}
                      {app.rejectionReason && (
                        <div className="text-[11px] text-[#DC2626] font-bold mt-1">
                          Reason: {app.rejectionReason}
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase border ${
                          app.status === 'APPROVED'
                            ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                            : app.status === 'PENDING'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-red-50 text-[#DC2626] border-red-200'
                        }`}
                      >
                        {app.status === 'APPROVED' ? (
                          <CheckCircle className="h-3 w-3" />
                        ) : app.status === 'PENDING' ? (
                          <Clock className="h-3 w-3" />
                        ) : (
                          <XCircle className="h-3 w-3" />
                        )}
                        {app.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {app.status === 'PENDING' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onApproveApplication(app)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-xs transition"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenReviewModal({ open: true, app, action: 'REJECT', reason: '' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-[#DC2626] hover:bg-red-100 border border-red-200 font-bold text-xs transition"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenReviewModal({ open: true, app, action: 'MORE_INFO', reason: '' })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 font-bold text-xs transition"
                          >
                            Info
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenReviewModal({
                              open: true,
                              app,
                              action: 'REJECT',
                              reason: app.rejectionReason || '',
                            })
                          }
                          className="text-[11px] font-bold text-[#2563EB] hover:underline"
                        >
                          Modify Review
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              {applications.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-[#64748B]">
                    No provider service applications submitted yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminBookingsTab({ bookings = [] }) {
  return (
    <div className="space-y-5 animate-fadeIn">
      <div>
        <h2 className="text-lg font-extrabold text-[#0F172A]">Platform Bookings & Dispatch Audit</h2>
        <p className="text-xs text-[#64748B]">All bookings scheduled across Quick-Fix</p>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            <tr>
              <th className="p-4">Booking ID</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Provider</th>
              <th className="p-4">Status</th>
              <th className="p-4">Total Fare</th>
              <th className="p-4">Scheduled Window</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {bookings.map((b) => (
              <tr key={b.uniqueId || b.bookingUniqueId} className="hover:bg-[#F8FAFC] transition">
                <td className="p-4 font-mono font-bold text-[#2563EB]">
                  {b.uniqueId || b.bookingUniqueId}
                </td>
                <td className="p-4 font-semibold text-[#0F172A]">
                  {b.customerUniqueId || b.customerId || 'Customer'}
                </td>
                <td className="p-4 text-[#64748B]">{b.providerUniqueId || b.providerId || 'Provider'}</td>
                <td className="p-4">
                  <StatusBadge status={b.bookingStatus || b.status} />
                </td>
                <td className="p-4 font-extrabold text-[#14213D] tabular-nums">
                  ₹{b.totalAmount || b.totalPrice || 0}
                </td>
                <td className="p-4 text-[#64748B]">
                  {b.scheduledStartTime
                    ? new Date(b.scheduledStartTime).toLocaleString()
                    : b.bookingDate || 'N/A'}
                </td>
              </tr>
            ))}
            {bookings.length === 0 && (
              <tr>
                <td colSpan="6" className="p-8 text-center text-[#64748B]">
                  No bookings logged yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminServicesTab({ services = [], searchTerm, setSearchTerm }) {
  const filtered = services.filter(
    (s) =>
      !searchTerm ||
      s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.categoryName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-5 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F172A]">Service Catalogue & Pricing Models</h2>
          <p className="text-xs text-[#64748B]">Active services, pricing strategies, and starting rates</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#64748B]" />
          <input
            type="text"
            placeholder="Filter services..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
            <tr>
              <th className="p-4">Service</th>
              <th className="p-4">Category</th>
              <th className="p-4">Pricing Model</th>
              <th className="p-4">Starting Price</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Preview</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((srv) => {
              const meta = getPricingModelMeta(srv.pricingModel);
              return (
                <tr key={srv.uniqueId} className="hover:bg-[#F8FAFC] transition">
                  <td className="p-4">
                    <div className="font-bold text-[#0F172A]">{srv.name}</div>
                    <div className="text-[10px] text-[#64748B] font-mono">{srv.uniqueId}</div>
                  </td>
                  <td className="p-4 text-[#64748B]">{srv.categoryName || 'General'}</td>
                  <td className="p-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${meta.badge}`}>
                      {meta.label}
                    </span>
                  </td>
                  <td className="p-4 font-extrabold text-[#14213D] tabular-nums">
                    {srv.pricingModel === 'QUOTATION' ? 'Custom Quote' : `₹${srv.startingPrice}`}
                  </td>
                  <td className="p-4">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#16A34A]">
                      <CheckCircle className="h-3 w-3" /> Active
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <Link
                      to={`/services/${srv.uniqueId}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#2563EB] hover:bg-blue-100 transition"
                    >
                      <Eye className="h-3 w-3" /> Inspect
                    </Link>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan="6" className="p-8 text-center text-[#64748B]">
                  No services found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
