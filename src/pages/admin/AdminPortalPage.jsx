import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Wrench,
  CalendarCheck,
  IndianRupee,
  FileText,
  RefreshCw,
  AlertTriangle,
  Briefcase,
  BookOpen,
  Layers,
  Activity,
  User,
  Users,
  LifeBuoy,
} from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import { serviceApi } from '../../api/serviceApi';
import { supportApi } from '../../api/supportApi';
import { useNotification } from '../../context/NotificationContext';
import { Modal } from '../../components/ui/UiPrimitives';
import AdminOverview from '../../components/admin/AdminOverview';
import {
  AdminCustomersTab,
  AdminProvidersTab,
  AdminApplicationsTab,
  AdminBookingsTab,
  AdminServicesTab,
} from '../../components/admin/AdminOperationsTabs';
import {
  AdminGuidanceTab,
  AdminFinanceTab,
  AdminAuditTab,
  AdminProfileTab,
} from '../../components/admin/AdminFinanceGuidanceTabs';

export default function AdminPortalPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { showToast } = useNotification();

  const [adminProfile, setAdminProfile] = useState({
    name: 'Root Administrator',
    email: 'admin@quixfix.local',
    role: 'SUPER_ADMIN',
    department: 'Global Operations & Platform Trust',
    phone: '+91 (080) 4123-8899',
    notifications: {
      highValueAlerts: true,
      providerApplications: true,
      dailyLedgerReconciliation: true,
      systemErrorSpikes: true,
    },
  });

  const [editAdminModal, setEditAdminModal] = useState(false);
  const [editAdminForm, setEditAdminForm] = useState({
    name: adminProfile.name,
    phone: adminProfile.phone,
    department: adminProfile.department,
  });
  const [apiKeyMasked, setApiKeyMasked] = useState(true);
  const [copiedKey, setCopiedKey] = useState(false);
  const [diagFeedback, setDiagFeedback] = useState(null);

  const [providers, setProviders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [ledgerEntries, setLedgerEntries] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [services, setServices] = useState([]);
  const [applications, setApplications] = useState([]);
  const [tickets, setTickets] = useState([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState('ALL');
  const [reviewModal, setReviewModal] = useState({ open: false, app: null, action: '', reason: '' });

  const [selectedServiceForGuidance, setSelectedServiceForGuidance] = useState('');
  const [guidanceForm, setGuidanceForm] = useState(null);
  const [loadingGuidance, setLoadingGuidance] = useState(false);
  const [savingGuidance, setSavingGuidance] = useState(false);
  const [guidanceMsg, setGuidanceMsg] = useState('');

  const [selectedProviderForPayout, setSelectedProviderForPayout] = useState('');
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutMessage, setPayoutMessage] = useState('');

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [provRes, bookRes, ledgerRes, auditRes, srvRes, appRes, tktRes] =
        await Promise.allSettled([
          adminApi.getAllProviders(),
          adminApi.getAllBookings(),
          adminApi.getAllLedgerEntries(),
          adminApi.getAuditLogs(),
          serviceApi.getAllServices(),
          adminApi.getServiceApplications(),
          supportApi.getAllTickets(),
        ]);

      if (provRes.status === 'fulfilled') setProviders(Array.isArray(provRes.value) ? provRes.value : []);
      if (bookRes.status === 'fulfilled') setBookings(Array.isArray(bookRes.value) ? bookRes.value : []);
      if (ledgerRes.status === 'fulfilled')
        setLedgerEntries(Array.isArray(ledgerRes.value) ? ledgerRes.value : []);
      if (auditRes.status === 'fulfilled') setAuditLogs(Array.isArray(auditRes.value) ? auditRes.value : []);
      if (srvRes.status === 'fulfilled') setServices(Array.isArray(srvRes.value) ? srvRes.value : []);
      if (appRes.status === 'fulfilled')
        setApplications(Array.isArray(appRes.value) ? appRes.value : []);
      if (tktRes.status === 'fulfilled') setTickets(Array.isArray(tktRes.value) ? tktRes.value : []);
    } catch {
      setError('Failed to synchronize admin console data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const derivedCustomers = useMemo(() => {
    const map = new Map();
    bookings.forEach((b) => {
      const cid = b.customerUniqueId || b.customerId;
      if (!cid) return;
      const existing = map.get(cid) || {
        customerUniqueId: cid,
        name: b.customerName || cid,
        bookingsCount: 0,
        totalSpend: 0,
        latestBookingDate: b.bookingDate || '',
      };
      existing.bookingsCount += 1;
      existing.totalSpend += Number(b.totalAmount || b.totalPrice) || 0;
      map.set(cid, existing);
    });
    return Array.from(map.values());
  }, [bookings]);

  const handleApproveApplication = async (app) => {
    try {
      await adminApi.reviewServiceApplication(app.uniqueId, { status: 'APPROVED' });
      await adminApi.logAction({
        actor: 'ADMIN_CONSOLE',
        action: 'APPROVE_SERVICE_APPLICATION',
        targetType: 'PROVIDER_SERVICE_APPLICATION',
        targetId: app.uniqueId,
        reason: `Approved provider ${app.providerName} for ${app.serviceName}`,
      });
      showToast(`Approved ${app.providerName} for ${app.serviceName}`, 'success');
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to approve application', 'error');
    }
  };

  const handleReviewActionSubmit = async (e) => {
    e.preventDefault();
    if (!reviewModal.app) return;
    try {
      const targetStatus = reviewModal.action === 'REJECT' ? 'REJECTED' : 'MORE_INFO_REQUESTED';
      await adminApi.reviewServiceApplication(reviewModal.app.uniqueId, {
        status: targetStatus,
        rejectionReason: reviewModal.action === 'REJECT' ? reviewModal.reason : null,
        adminNotes: reviewModal.reason,
      });
      await adminApi.logAction({
        actor: 'ADMIN_CONSOLE',
        action: `${targetStatus}_SERVICE_APPLICATION`,
        targetType: 'PROVIDER_SERVICE_APPLICATION',
        targetId: reviewModal.app.uniqueId,
        reason: reviewModal.reason,
      });
      setReviewModal({ open: false, app: null, action: '', reason: '' });
      showToast(`Application updated: ${targetStatus}`, 'success');
      fetchData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update review', 'error');
    }
  };

  const handleSelectServiceForGuidance = async (serviceUniqueId) => {
    setSelectedServiceForGuidance(serviceUniqueId);
    if (!serviceUniqueId) {
      setGuidanceForm(null);
      return;
    }
    setLoadingGuidance(true);
    setGuidanceMsg('');
    try {
      const data = await adminApi.getServiceGuidance(serviceUniqueId);
      setGuidanceForm(data);
    } catch {
      showToast('Could not fetch guidance details.', 'error');
    } finally {
      setLoadingGuidance(false);
    }
  };

  const handleSaveGuidance = async (e) => {
    e.preventDefault();
    if (!guidanceForm) return;
    setSavingGuidance(true);
    setGuidanceMsg('');
    try {
      await adminApi.saveServiceGuidance({
        serviceUniqueId: guidanceForm.serviceUniqueId,
        overview: guidanceForm.overview,
        inclusions: guidanceForm.inclusions,
        exclusions: guidanceForm.exclusions,
        responsibilities: guidanceForm.responsibilities,
        minExperienceYears: Number(guidanceForm.minExperienceYears || 1),
        estimatedDuration: guidanceForm.estimatedDuration,
        estimatedEarningMin: Number(guidanceForm.estimatedEarningMin || 0),
        estimatedEarningMax: Number(guidanceForm.estimatedEarningMax || 0),
        earningBasis: guidanceForm.earningBasis,
        safetyInstructions: guidanceForm.safetyInstructions,
        eligibilityCriteria: guidanceForm.eligibilityCriteria,
        active: true,
      });
      await adminApi.logAction({
        actor: 'ADMIN_CONSOLE',
        action: 'UPDATE_SERVICE_GUIDANCE',
        targetType: 'SERVICE_GUIDANCE',
        targetId: guidanceForm.serviceUniqueId,
        reason: `Updated guidance for ${guidanceForm.serviceName}`,
      });
      setGuidanceMsg('Service guidance updated successfully!');
      showToast('Service guidance saved', 'success');
    } catch (err) {
      showToast('Failed to update guidance: ' + (err.response?.data?.message || err.message), 'error');
    } finally {
      setSavingGuidance(false);
    }
  };

  const handleDocumentStatus = async (documentId, status) => {
    try {
      await adminApi.updateDocumentStatus(documentId, status);
      await adminApi.logAction({
        actor: 'ADMIN_CONSOLE',
        action: `DOC_${status}`,
        targetType: 'PROVIDER_DOCUMENT',
        targetId: String(documentId),
        reason: `Document marked ${status}`,
      });
      showToast(`Document marked ${status}`, 'success');
      fetchData();
    } catch {
      showToast('Failed to update document status', 'error');
    }
  };

  const handleCreatePayout = async (e) => {
    e.preventDefault();
    if (!selectedProviderForPayout || !payoutAmount) return;
    try {
      setPayoutMessage('Processing payout...');
      await adminApi.createPayout(selectedProviderForPayout, parseFloat(payoutAmount));
      await adminApi.logAction({
        actor: 'ADMIN_CONSOLE',
        action: 'CREATE_PAYOUT',
        targetType: 'PROVIDER',
        targetId: selectedProviderForPayout,
        reason: `Payout of ₹${payoutAmount} issued`,
      });
      setPayoutMessage('Payout created successfully!');
      showToast('Provider payout recorded', 'success');
      setPayoutAmount('');
      fetchData();
    } catch (err) {
      setPayoutMessage('Payout failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const pendingVerifications = providers.filter(
    (p) => !p?.verified || p?.verificationStatus === 'PENDING'
  ).length;
  const pendingApplications = applications.filter(
    (a) => String(a?.status).toUpperCase() === 'PENDING'
  ).length;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'customers', label: `Customers (${derivedCustomers.length})`, icon: Users },
    { id: 'providers', label: `Providers (${pendingVerifications})`, icon: Wrench },
    { id: 'applications', label: `Applications (${pendingApplications})`, icon: Briefcase },
    { id: 'bookings', label: `Bookings (${bookings.length})`, icon: CalendarCheck },
    { id: 'services', label: `Catalogue & Pricing (${services.length})`, icon: Layers },
    { id: 'guidance', label: 'Service Guidance', icon: BookOpen },
    { id: 'finance', label: 'Revenue & Payouts', icon: IndianRupee },
    { id: 'audit', label: 'Reports & Audit', icon: FileText },
    { id: 'admin-profile', label: 'Settings & Alerts', icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-[#14213D] text-white border-b border-white/10 px-4 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB] flex items-center justify-center">
            <ShieldCheck className="h-5 w-5 text-[#F59E0B]" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight font-display">
              Quick-Fix <span className="text-[#60A5FA]">Admin Console</span>
            </h1>
            <p className="text-[10px] text-slate-400 hidden sm:block">
              Enterprise Operations, Compliance & Financial Ledger
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/support"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-1.5 text-xs font-bold transition"
          >
            <LifeBuoy className="h-3.5 w-3.5 text-[#F59E0B]" /> Support Desk ({tickets.length})
          </Link>

          <button
            type="button"
            onClick={fetchData}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-1.5 text-xs font-bold transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <Link
            to="/"
            className="rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-bold text-white transition"
          >
            Exit
          </Link>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 shrink-0 flex-col bg-white border-r border-slate-200 p-4 space-y-1">
          <span className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
            Platform Management
          </span>
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition text-left ${
                  active
                    ? 'bg-[#14213D] text-white shadow-xs'
                    : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F59E0B]' : ''}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Mobile / Tablet Horizontal Nav */}
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2.5 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  active ? 'bg-[#14213D] text-white' : 'bg-[#F8FAFC] text-[#64748B]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Content Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl space-y-6">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-bold text-[#DC2626] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === 'overview' && (
            <AdminOverview
              bookings={bookings}
              providers={providers}
              services={services}
              ledgerEntries={ledgerEntries}
              auditLogs={auditLogs}
              applications={applications}
              tickets={tickets}
              customers={derivedCustomers}
              onSelectTab={setActiveTab}
            />
          )}

          {activeTab === 'customers' && (
            <AdminCustomersTab
              customers={derivedCustomers}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
            />
          )}

          {activeTab === 'providers' && (
            <AdminProvidersTab
              providers={providers}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              onDocumentStatus={handleDocumentStatus}
            />
          )}

          {activeTab === 'applications' && (
            <AdminApplicationsTab
              applications={applications}
              appStatusFilter={appStatusFilter}
              setAppStatusFilter={setAppStatusFilter}
              onApproveApplication={handleApproveApplication}
              onOpenReviewModal={setReviewModal}
            />
          )}

          {activeTab === 'bookings' && <AdminBookingsTab bookings={bookings} />}

          {activeTab === 'services' && (
            <AdminServicesTab
              services={services}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
            />
          )}

          {activeTab === 'guidance' && (
            <AdminGuidanceTab
              services={services}
              selectedServiceForGuidance={selectedServiceForGuidance}
              onSelectService={handleSelectServiceForGuidance}
              guidanceForm={guidanceForm}
              setGuidanceForm={setGuidanceForm}
              loadingGuidance={loadingGuidance}
              savingGuidance={savingGuidance}
              guidanceMsg={guidanceMsg}
              onSaveGuidance={handleSaveGuidance}
            />
          )}

          {activeTab === 'finance' && (
            <AdminFinanceTab
              ledgerEntries={ledgerEntries}
              selectedProviderForPayout={selectedProviderForPayout}
              setSelectedProviderForPayout={setSelectedProviderForPayout}
              payoutAmount={payoutAmount}
              setPayoutAmount={setPayoutAmount}
              payoutMessage={payoutMessage}
              onCreatePayout={handleCreatePayout}
            />
          )}

          {activeTab === 'audit' && <AdminAuditTab auditLogs={auditLogs} />}

          {activeTab === 'admin-profile' && (
            <AdminProfileTab
              adminProfile={adminProfile}
              setAdminProfile={setAdminProfile}
              onOpenEditModal={() => {
                setEditAdminForm({
                  name: adminProfile.name,
                  phone: adminProfile.phone,
                  department: adminProfile.department,
                });
                setEditAdminModal(true);
              }}
              apiKeyMasked={apiKeyMasked}
              setApiKeyMasked={setApiKeyMasked}
              copiedKey={copiedKey}
              setCopiedKey={setCopiedKey}
              diagFeedback={diagFeedback}
              setDiagFeedback={setDiagFeedback}
              checkingDiagnostics={checkingDiagnostics}
              setCheckingDiagnostics={setCheckingDiagnostics}
            />
          )}
        </main>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        open={editAdminModal}
        onClose={() => setEditAdminModal(false)}
        title="Edit Admin Profile Details"
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAdminProfile((prev) => ({
              ...prev,
              name: editAdminForm.name,
              phone: editAdminForm.phone,
              department: editAdminForm.department,
            }));
            setEditAdminModal(false);
            showToast('Admin profile updated', 'success');
          }}
          className="space-y-4 text-xs"
        >
          <div>
            <label className="block font-bold text-[#0F172A] uppercase mb-1">Display Name</label>
            <input
              type="text"
              required
              value={editAdminForm.name}
              onChange={(e) => setEditAdminForm({ ...editAdminForm, name: e.target.value })}
              className="w-full p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-[#0F172A] uppercase mb-1">Department</label>
            <input
              type="text"
              required
              value={editAdminForm.department}
              onChange={(e) => setEditAdminForm({ ...editAdminForm, department: e.target.value })}
              className="w-full p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-[#0F172A] uppercase mb-1">Phone</label>
            <input
              type="text"
              required
              value={editAdminForm.phone}
              onChange={(e) => setEditAdminForm({ ...editAdminForm, phone: e.target.value })}
              className="w-full p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditAdminModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-[#64748B] font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Application Review Modal */}
      <Modal
        open={reviewModal.open}
        onClose={() => setReviewModal({ open: false, app: null, action: '', reason: '' })}
        title={reviewModal.action === 'REJECT' ? 'Reject Application' : 'Request Additional Details'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleReviewActionSubmit} className="space-y-4 text-xs">
          <p className="text-[#64748B]">
            Provider: <strong className="text-[#0F172A]">{reviewModal.app?.providerName}</strong> (
            {reviewModal.app?.serviceName})
          </p>
          <textarea
            rows="3"
            required
            placeholder="Provide clear feedback visible to the technician..."
            value={reviewModal.reason}
            onChange={(e) => setReviewModal({ ...reviewModal, reason: e.target.value })}
            className="w-full p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 focus:bg-white focus:ring-2 focus:ring-[#2563EB] focus:outline-none"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReviewModal({ open: false, app: null, action: '', reason: '' })}
              className="px-4 py-2 rounded-xl border border-slate-200 text-[#64748B] font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-4 py-2 rounded-xl text-white font-bold ${
                reviewModal.action === 'REJECT'
                  ? 'bg-[#DC2626] hover:bg-red-700'
                  : 'bg-[#F59E0B] hover:bg-amber-600'
              }`}
            >
              {reviewModal.action === 'REJECT' ? 'Confirm Rejection' : 'Send Feedback'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
