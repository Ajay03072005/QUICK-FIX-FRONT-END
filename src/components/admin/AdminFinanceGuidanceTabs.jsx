import React from 'react';
import {
  BookOpen,
  Sparkles,
  CheckCircle,
  CreditCard,
  ShieldCheck,
  User,
  Lock,
  Bell,
  Edit3,
  Copy,
  CheckCheck,
  Activity,
} from 'lucide-react';
import { serviceApi } from '../../api/serviceApi';

export function AdminGuidanceTab({
  services = [],
  selectedServiceForGuidance,
  onSelectService,
  guidanceForm,
  setGuidanceForm,
  loadingGuidance,
  savingGuidance,
  guidanceMsg,
  onSaveGuidance,
}) {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F172A]">Service Guidance Configuration</h2>
          <p className="text-xs text-[#64748B]">
            Maintain standard work procedures, inclusions, safety rules, and estimated payout ranges
          </p>
        </div>

        <select
          value={selectedServiceForGuidance}
          onChange={(e) => onSelectService(e.target.value)}
          className="w-full sm:w-72 p-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        >
          <option value="">-- Choose a Service to Edit --</option>
          {services.map((s) => (
            <option key={s.uniqueId} value={s.uniqueId}>
              {s.name} ({s.pricingModel || 'FIXED'})
            </option>
          ))}
        </select>
      </div>

      {guidanceMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-[#16A34A] text-xs font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4" /> {guidanceMsg}
        </div>
      )}

      {loadingGuidance ? (
        <div className="p-12 text-center text-[#64748B] text-xs font-bold bg-white rounded-2xl border border-slate-200">
          Loading service guidance details...
        </div>
      ) : !guidanceForm ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200/90 text-center space-y-3">
          <BookOpen className="w-10 h-10 text-[#2563EB] mx-auto" />
          <h3 className="text-sm font-extrabold text-[#0F172A]">Select a Service Above</h3>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            Pick any catalogue service from the dropdown to edit its guidance overview, responsibilities, and provider payouts.
          </p>
        </div>
      ) : (
        <form
          onSubmit={onSaveGuidance}
          className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 space-y-6 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-4 gap-3">
            <div>
              <h3 className="text-base font-extrabold text-[#0F172A]">
                {guidanceForm.serviceName} Guidance
              </h3>
              <p className="text-xs text-[#64748B]">
                Model: {guidanceForm.pricingModel} • Type: {guidanceForm.serviceType}
              </p>
            </div>
            <button
              type="submit"
              disabled={savingGuidance}
              className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs transition flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[#F59E0B]" />{' '}
              {savingGuidance ? 'Saving...' : 'Save Guidance'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              { key: 'overview', label: 'Service Overview' },
              { key: 'responsibilities', label: 'Step-by-Step Responsibilities' },
              { key: 'inclusions', label: "Inclusions (What's Included)" },
              { key: 'exclusions', label: 'Exclusions' },
              { key: 'safetyInstructions', label: 'Safety Precautions' },
              { key: 'eligibilityCriteria', label: 'Eligibility Criteria' },
            ].map((field) => (
              <div key={field.key}>
                <label className="block font-bold text-[#0F172A] uppercase mb-1.5 text-[11px]">
                  {field.label}
                </label>
                <textarea
                  rows="3"
                  value={guidanceForm[field.key] || ''}
                  onChange={(e) => setGuidanceForm({ ...guidanceForm, [field.key]: e.target.value })}
                  className="w-full p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-[#0F172A] focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100">
            <div>
              <label className="block font-bold text-[#0F172A] uppercase mb-1 text-[11px]">
                Min Earning (₹)
              </label>
              <input
                type="number"
                value={guidanceForm.estimatedEarningMin || 0}
                onChange={(e) =>
                  setGuidanceForm({ ...guidanceForm, estimatedEarningMin: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-[#0F172A] uppercase mb-1 text-[11px]">
                Max Earning (₹)
              </label>
              <input
                type="number"
                value={guidanceForm.estimatedEarningMax || 0}
                onChange={(e) =>
                  setGuidanceForm({ ...guidanceForm, estimatedEarningMax: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-[#0F172A] uppercase mb-1 text-[11px]">
                Min Experience (Yrs)
              </label>
              <input
                type="number"
                value={guidanceForm.minExperienceYears || 1}
                onChange={(e) =>
                  setGuidanceForm({ ...guidanceForm, minExperienceYears: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-[#0F172A] uppercase mb-1 text-[11px]">
                Est. Duration
              </label>
              <input
                type="text"
                value={guidanceForm.estimatedDuration || ''}
                onChange={(e) =>
                  setGuidanceForm({ ...guidanceForm, estimatedDuration: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200"
              />
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

export function AdminFinanceTab({
  ledgerEntries = [],
  selectedProviderForPayout,
  setSelectedProviderForPayout,
  payoutAmount,
  setPayoutAmount,
  payoutMessage,
  onCreatePayout,
}) {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-3">
        <h2 className="text-sm font-extrabold flex items-center gap-2 text-[#0F172A]">
          <CreditCard className="h-4 w-4 text-[#2563EB]" /> Issue Provider Bank Settlement Payout
        </h2>
        <p className="text-xs text-[#64748B]">
          Disburse verified settlement transfers against provider earnings ledger.
        </p>

        <form onSubmit={onCreatePayout} className="pt-2 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="block text-[11px] font-bold text-[#0F172A] mb-1 uppercase">
              Provider Unique ID
            </label>
            <input
              type="text"
              required
              placeholder="e.g. PRO-XXXX"
              value={selectedProviderForPayout}
              onChange={(e) => setSelectedProviderForPayout(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0F172A] focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
            />
          </div>
          <div className="flex-1">
            <label className="block text-[11px] font-bold text-[#0F172A] mb-1 uppercase">
              Payout Amount (₹)
            </label>
            <input
              type="number"
              step="0.01"
              required
              placeholder="0.00"
              value={payoutAmount}
              onChange={(e) => setPayoutAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0F172A] focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-6 py-2.5 text-xs font-bold text-white transition"
          >
            Settle Payout
          </button>
        </form>
        {payoutMessage && <p className="text-xs font-bold text-[#16A34A]">{payoutMessage}</p>}
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4">
        <h3 className="text-sm font-extrabold text-[#0F172A]">Platform Double-Entry Ledger</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[11px] text-[#64748B] font-bold uppercase tracking-wider">
              <tr>
                <th className="p-3">Entry ID</th>
                <th className="p-3">Booking / Ref</th>
                <th className="p-3">Type</th>
                <th className="p-3">Account</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ledgerEntries.map((e, idx) => (
                <tr key={e.id || idx} className="hover:bg-[#F8FAFC] transition">
                  <td className="p-3 text-[#64748B] font-mono">#{e.id || idx + 1}</td>
                  <td className="p-3 font-semibold text-[#0F172A]">
                    {e.bookingUniqueId || e.reference || 'SYSTEM'}
                  </td>
                  <td className="p-3 font-bold text-[#16A34A]">{e.entryType || 'CREDIT'}</td>
                  <td className="p-3 text-[#64748B] font-mono">{e.accountName || 'PLATFORM_REVENUE'}</td>
                  <td className="p-3 font-extrabold text-[#14213D] tabular-nums">₹{e.amount || 0}</td>
                  <td className="p-3 text-[#64748B]">
                    {e.createdAt ? new Date(e.createdAt).toLocaleString() : 'N/A'}
                  </td>
                </tr>
              ))}
              {ledgerEntries.length === 0 && (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-[#64748B]">
                    No ledger entries posted yet.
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

export function AdminAuditTab({ auditLogs = [] }) {
  return (
    <div className="space-y-5 animate-fadeIn">
      <div>
        <h2 className="text-lg font-extrabold text-[#0F172A]">System Reports & Security Audit Trail</h2>
        <p className="text-xs text-[#64748B]">Immutable audit log of verification, payout, and catalogue actions</p>
      </div>
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6">
        <div className="divide-y divide-slate-100">
          {auditLogs.map((log, idx) => (
            <div key={log.id || idx} className="py-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[#2563EB]">{log.actor}</span>
                <span className="text-[#64748B]">
                  {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'Recent'}
                </span>
              </div>
              <div className="mt-1 font-bold text-[#0F172A]">{log.action}</div>
              <div className="mt-0.5 text-[#64748B]">
                Target: {log.targetType} ({log.targetId})
              </div>
              {log.reason && <p className="mt-1 text-[#64748B] italic">Reason: {log.reason}</p>}
            </div>
          ))}
          {auditLogs.length === 0 && (
            <p className="py-8 text-center text-xs text-[#64748B]">
              No administrative audit events logged yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminProfileTab({
  adminProfile,
  setAdminProfile,
  onOpenEditModal,
  apiKeyMasked,
  setApiKeyMasked,
  copiedKey,
  setCopiedKey,
  diagFeedback,
  setDiagFeedback,
  checkingDiagnostics,
  setCheckingDiagnostics,
}) {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="rounded-2xl bg-[#14213D] text-white p-6 sm:p-8 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#2563EB] flex items-center justify-center text-2xl font-extrabold">
            {adminProfile.name.charAt(0)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold">{adminProfile.name}</h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F59E0B] text-[#14213D]">
                {adminProfile.role}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {adminProfile.email} • {adminProfile.department}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onOpenEditModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs font-bold"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#F59E0B]" /> Edit Profile
          </button>
          <button
            type="button"
            disabled={checkingDiagnostics}
            onClick={async () => {
              setCheckingDiagnostics(true);
              setDiagFeedback('Checking service API...');
              try {
                await serviceApi.getAllServices();
                setDiagFeedback('Service API responded successfully.');
              } catch (err) {
                setDiagFeedback(`API check failed: ${err.message}`);
              } finally {
                setCheckingDiagnostics(false);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-bold"
          >
            <Activity className="w-3.5 h-3.5" /> {checkingDiagnostics ? 'Checking...' : 'API Diagnostics'}
          </button>
        </div>
      </div>

      {diagFeedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#16A34A] flex justify-between items-center">
          <span>{diagFeedback}</span>
          <button type="button" onClick={() => setDiagFeedback(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4">
          <h3 className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2">
            <User className="w-4 h-4 text-[#2563EB]" /> Administrative Identity
          </h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
              <span className="text-[10px] font-bold uppercase text-[#64748B] block">Department</span>
              <span className="font-bold text-[#0F172A]">{adminProfile.department}</span>
            </div>
            <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
              <span className="text-[10px] font-bold uppercase text-[#64748B] block">Contact Phone</span>
              <span className="font-bold text-[#0F172A]">{adminProfile.phone}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#14213D] text-white space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#F59E0B]" /> Admin API Key
              </span>
              <button
                type="button"
                onClick={() => setApiKeyMasked(!apiKeyMasked)}
                className="text-[11px] font-bold text-slate-300 hover:text-white"
              >
                {apiKeyMasked ? 'Reveal' : 'Hide'}
              </button>
            </div>
            <div className="flex items-center gap-2 bg-[#0F172A] p-2.5 rounded-xl font-mono text-xs">
              <span className="flex-1 truncate text-slate-300">
                {apiKeyMasked ? 'qf_live_root_9a8f••••••••••••382b' : 'qf_live_root_9a8f27301c22d4ef00382b'}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText('qf_live_root_9a8f27301c22d4ef00382b');
                  setCopiedKey(true);
                  setTimeout(() => setCopiedKey(false), 2000);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#2563EB] text-white text-[11px] font-bold inline-flex items-center gap-1"
              >
                {copiedKey ? <CheckCheck className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copiedKey ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 space-y-4">
          <h3 className="text-sm font-extrabold text-[#0F172A] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#F59E0B]" /> Operations Notification Preferences
          </h3>
          <div className="space-y-3 text-xs">
            {[
              { key: 'highValueAlerts', label: 'High-Value Booking Alerts (> ₹5,000)' },
              { key: 'providerApplications', label: 'Provider Onboarding Applications' },
              { key: 'dailyLedgerReconciliation', label: 'Daily Ledger Reconciliation Summary' },
              { key: 'systemErrorSpikes', label: 'API Latency & Error Spike Alerts' },
            ].map((pref) => (
              <label
                key={pref.key}
                className="flex items-center justify-between p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/70 cursor-pointer"
              >
                <span className="font-bold text-[#0F172A]">{pref.label}</span>
                <input
                  type="checkbox"
                  checked={adminProfile.notifications[pref.key]}
                  onChange={() =>
                    setAdminProfile((prev) => ({
                      ...prev,
                      notifications: {
                        ...prev.notifications,
                        [pref.key]: !prev.notifications[pref.key],
                      },
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                />
              </label>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-[#16A34A] font-semibold pt-1">
            <ShieldCheck className="w-4 h-4" /> Role-based isolation enforced across all portals
          </div>
        </div>
      </div>
    </div>
  );
}
