import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Briefcase,
  Wrench,
  Package,
  IndianRupee,
  AlertCircle,
  Sparkles,
  Send,
  Clock,
} from 'lucide-react';
import ProviderPortalNav from '../../components/provider/ProviderPortalNav';
import Footer from '../../components/common/Footer';
import { Modal } from '../../components/ui/UiPrimitives';
import { providerApi } from '../../api/providerApi';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';

export default function ProviderServiceGuidancePage() {
  const { serviceUniqueId } = useParams();
  const { user } = useAuth();
  const { showToast } = useNotification();

  const [guidance, setGuidance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    experienceYears: 1,
    certifications: '',
    serviceArea: '',
    notes: '',
    agreedToSafety: false,
    agreedToTools: false,
  });

  const loadData = () => {
    setLoading(true);
    providerApi
      .getServiceGuidance(serviceUniqueId, user?.providerUniqueId)
      .then((data) => {
        setGuidance(data);
        setError('');
        if (data.minExperienceYears) {
          setForm((prev) => ({ ...prev, experienceYears: data.minExperienceYears }));
        }
      })
      .catch(() => setError('Could not load guidance for this service. Please try again.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [serviceUniqueId, user?.providerUniqueId]);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!form.agreedToSafety || !form.agreedToTools) {
      showToast('Please confirm all safety and equipment readiness checkmarks.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await providerApi.submitServiceApplication(user.providerUniqueId, {
        serviceUniqueId,
        experienceYears: Number(form.experienceYears),
        certifications: form.certifications,
        serviceArea: form.serviceArea,
        notes: form.notes,
      });
      showToast('Application submitted successfully! Admin team notified.', 'success');
      setShowApplyModal(false);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit application.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <ProviderPortalNav />
        <div className="container mx-auto px-4 py-24 text-center space-y-3 flex-1 flex flex-col justify-center items-center">
          <div className="w-10 h-10 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#64748B] font-semibold text-xs">Loading service guidance & checklists...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !guidance) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <ProviderPortalNav />
        <main className="container mx-auto px-4 py-16 flex-1 flex flex-col items-center justify-center text-center">
          <div className="max-w-md bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-extrabold text-[#0F172A]">Guidance Not Found</h1>
            <p className="text-xs text-[#64748B]">{error || 'Could not load service details.'}</p>
            <Link
              to="/provider/services/discover"
              className="inline-block px-5 py-2.5 bg-[#2563EB] text-white font-bold text-xs rounded-xl hover:bg-[#1D4ED8] transition"
            >
              Back to Discovery
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const appStatus = (guidance.currentApplicationStatus || 'NOT_APPLIED').toUpperCase();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <ProviderPortalNav />

      {/* Header Banner */}
      <div className="bg-[#14213D] text-white py-8 px-4 lg:px-8 border-b border-white/10">
        <div className="container mx-auto max-w-5xl space-y-4">
          <Link
            to="/provider/services/discover"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Discovery
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#2563EB]/30 text-blue-200 border border-blue-400/30 uppercase tracking-wider">
                Partner Onboarding & Scope Guide
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">{guidance.serviceName}</h1>
              <p className="text-slate-300 text-xs mt-1 max-w-2xl">{guidance.overview}</p>
            </div>

            <div>
              {appStatus === 'APPROVED' ? (
                <div className="px-4 py-2.5 rounded-xl bg-[#16A34A]/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> Approved Service
                </div>
              ) : appStatus === 'PENDING' ? (
                <div className="px-4 py-2.5 rounded-xl bg-[#F59E0B]/20 border border-amber-400/30 text-amber-200 text-xs font-bold flex items-center gap-2">
                  <Clock className="w-4 h-4" /> Under Review
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowApplyModal(true)}
                  className="px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-md transition flex items-center gap-2"
                >
                  <Send className="w-4 h-4" /> {appStatus === 'REJECTED' ? 'Re-apply with Updates' : 'Apply to Offer Service'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <main className="container mx-auto max-w-5xl px-4 lg:px-8 py-8 flex-1 space-y-6 animate-fadeIn">
        {appStatus === 'REJECTED' && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-[#DC2626] text-xs flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h2 className="font-extrabold text-sm">Previous Application Not Approved</h2>
              <p className="mt-0.5 font-semibold">
                Reason: {guidance.currentRejectionReason || 'Criteria or certification details incomplete.'}
              </p>
            </div>
          </div>
        )}

        {/* Earnings & Duration */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 space-y-4">
          <h2 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
            <IndianRupee className="w-5 h-5 text-[#16A34A]" /> Estimated Payout & Duration
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <span className="text-[10px] font-bold text-[#16A34A] block uppercase tracking-wider">
                Estimated Payout Range
              </span>
              <span className="text-xl font-extrabold text-[#0F172A] mt-1 block tabular-nums">
                ₹{guidance.estimatedEarningMin} – ₹{guidance.estimatedEarningMax}*
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
              <span className="text-[10px] font-bold text-[#64748B] block uppercase tracking-wider">
                Average Duration
              </span>
              <span className="text-xl font-extrabold text-[#0F172A] mt-1 block">
                {guidance.estimatedDuration || '45–90 mins'}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
              <span className="text-[10px] font-bold text-[#64748B] block uppercase tracking-wider">
                Pricing Basis
              </span>
              <span className="text-xl font-extrabold text-[#2563EB] mt-1 block">
                {guidance.pricingModel || 'FIXED'}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-[#64748B] bg-amber-50/60 p-3 rounded-xl border border-amber-200/50">
            * Payout figures are indicative estimates per completed booking and vary by configured customer options and distance.
          </p>
        </div>

        {/* Inclusions / Exclusions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 space-y-3">
            <div className="flex items-center gap-2 text-[#16A34A] font-extrabold text-sm">
              <CheckCircle2 className="w-4 h-4" /> Expected Inclusions
            </div>
            <div className="text-xs text-[#64748B] whitespace-pre-line leading-relaxed">
              {guidance.inclusions || 'Standard inspection, fault isolation, and clean completion.'}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 space-y-3">
            <div className="flex items-center gap-2 text-[#DC2626] font-extrabold text-sm">
              <XCircle className="w-4 h-4" /> Out of Scope (Exclusions)
            </div>
            <div className="text-xs text-[#64748B] whitespace-pre-line leading-relaxed">
              {guidance.exclusions || 'Major structural overhauls and unapproved spare parts.'}
            </div>
          </div>
        </div>

        {/* Responsibilities */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 space-y-3">
          <div className="flex items-center gap-2 text-base font-extrabold text-[#0F172A]">
            <Briefcase className="w-5 h-5 text-[#2563EB]" /> Technician Responsibilities
          </div>
          <div className="text-xs text-[#0F172A] whitespace-pre-line leading-loose bg-[#F8FAFC] p-5 rounded-xl border border-slate-200/70">
            {guidance.responsibilities || 'Follow standardized diagnostic checks and wear Quick-Fix safety protection.'}
          </div>
        </div>

        {/* Skills / Tools / Materials */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { title: 'Required Skills', icon: Sparkles, items: guidance.skills || [], tone: 'text-[#2563EB]' },
            { title: 'Tools Required', icon: Wrench, items: guidance.tools || [], tone: 'text-[#F59E0B]' },
            { title: 'Materials & Consumables', icon: Package, items: guidance.materials || [], tone: 'text-[#14213D]' },
          ].map((col) => (
            <div key={col.title} className="bg-white p-5 rounded-2xl border border-slate-200/90 space-y-3">
              <div className={`flex items-center gap-2 font-extrabold text-xs uppercase tracking-wider ${col.tone}`}>
                <col.icon className="w-4 h-4" /> {col.title} ({col.items.length})
              </div>
              <div className="space-y-2">
                {col.items.length === 0 ? (
                  <p className="text-xs text-[#64748B]">Standard trade kit applies.</p>
                ) : (
                  col.items.map((item, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F172A]">{item.name}</span>
                        {item.mandatory && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#2563EB]">
                            Required
                          </span>
                        )}
                      </div>
                      {item.notes && <p className="text-[11px] text-[#64748B] mt-1">{item.notes}</p>}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Eligibility & Safety */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 space-y-2">
            <div className="flex items-center gap-2 font-extrabold text-sm text-[#0F172A]">
              <ShieldCheck className="w-4 h-4 text-[#16A34A]" /> Eligibility Criteria
            </div>
            <p className="text-xs text-[#64748B]">
              Minimum Experience: <strong className="text-[#0F172A]">{guidance.minExperienceYears || 1} Year(s)</strong>
            </p>
            <p className="text-xs text-[#64748B] whitespace-pre-line">{guidance.eligibilityCriteria}</p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 space-y-2">
            <div className="flex items-center gap-2 font-extrabold text-sm text-[#0F172A]">
              <AlertCircle className="w-4 h-4 text-[#F59E0B]" /> Safety Instructions
            </div>
            <p className="text-xs text-[#64748B] whitespace-pre-line leading-relaxed">
              {guidance.safetyInstructions || 'Inspect isolation switches and wear protective gear prior to servicing.'}
            </p>
          </div>
        </div>
      </main>

      <Modal
        open={showApplyModal}
        onClose={() => setShowApplyModal(false)}
        title={`Apply for ${guidance.serviceName}`}
        subtitle="Submit your experience & equipment confirmation for Admin verification"
      >
        <form onSubmit={handleApply} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#0F172A] mb-1">Years of Experience *</label>
              <input
                type="number"
                min="0"
                required
                value={form.experienceYears}
                onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                className="w-full p-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#0F172A] mb-1">Preferred Coverage Area *</label>
              <input
                type="text"
                required
                placeholder="e.g. Coimbatore Central"
                value={form.serviceArea}
                onChange={(e) => setForm({ ...form, serviceArea: e.target.value })}
                className="w-full p-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#0F172A] mb-1">Certifications / Trade Credentials</label>
            <input
              type="text"
              placeholder="e.g. ITI Electrical License, OEM Certified"
              value={form.certifications}
              onChange={(e) => setForm({ ...form, certifications: e.target.value })}
              className="w-full p-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div>
            <label className="block font-bold text-[#0F172A] mb-1">Notes for Reviewer</label>
            <textarea
              rows="2"
              placeholder="Describe relevant hands-on expertise..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full p-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="space-y-2 bg-[#F8FAFC] p-3.5 rounded-xl border border-slate-200">
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.agreedToTools}
                onChange={(e) => setForm({ ...form, agreedToTools: e.target.checked })}
                className="mt-0.5 rounded border-slate-300 text-[#2563EB]"
              />
              <span className="text-[#0F172A]">I own and carry all required tools listed in this guidance.</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.agreedToSafety}
                onChange={(e) => setForm({ ...form, agreedToSafety: e.target.checked })}
                className="mt-0.5 rounded border-slate-300 text-[#2563EB]"
              />
              <span className="text-[#0F172A]">I agree to follow Quick-Fix safety protocols on every visit.</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowApplyModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-[#64748B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}
