import React, { useEffect, useState } from 'react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Bell,
  LogOut,
  CalendarDays,
  ClipboardCheck,
  ArrowUpRight,
  Settings2,
  Pencil,
  Save,
} from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import { Modal, StatCard } from '../../components/ui/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { bookingApi } from '../../api/bookingApi';
import { customerApi } from '../../api/customerApi';
import { useNotification } from '../../context/NotificationContext';

const InfoItem = ({ icon: Icon, label, value }) => (
  <div className="flex gap-3 rounded-xl bg-[#F8FAFC] border border-slate-200/70 p-4">
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#2563EB] border border-slate-200/60">
      <Icon size={18} />
    </span>
    <div className="min-w-0">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-[#0F172A]">{value || 'Not added yet'}</p>
    </div>
  </div>
);

export default function CustomerProfilePage() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useNotification();
  const [bookings, setBookings] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [profile, setProfile] = useState(user || {});
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({ firstName: '', lastName: '', phoneNumber: '' });

  useEffect(() => {
    if (!user?.customerUniqueId) return;
    customerApi
      .getCustomerProfile(user.customerUniqueId)
      .then((data) => setProfile({ ...user, ...data }))
      .catch(() => setProfile(user || {}));
    bookingApi.getCustomerBookings(user.customerUniqueId).then(setBookings).catch(() => setBookings([]));
    customerApi.getSavedAddresses(user.customerUniqueId).then(setAddresses).catch(() => setAddresses([]));
  }, [user]);

  const openEditor = () => {
    const parts = (profile.name || user?.name || '').trim().split(/\s+/);
    setEditForm({
      firstName: profile.firstName || parts[0] || '',
      lastName: profile.lastName || parts.slice(1).join(' '),
      phoneNumber: profile.phone || profile.phoneNumber || user?.phone || '',
    });
    setEditing(true);
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!user?.customerUniqueId) return;
    setSaving(true);
    try {
      const updated = await customerApi.updateCustomerProfile(user.customerUniqueId, {
        ...profile,
        ...editForm,
        profileImage: profile.profileImage || user?.avatar,
      });
      setProfile({ ...profile, ...updated });
      updateUser(updated);
      setEditing(false);
      showToast('Profile updated successfully.', 'success');
    } catch {
      showToast('Could not update your profile. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const validBookings = bookings.filter((b) => {
    if (!b) return false;
    const status = String(b.status || '').toUpperCase();
    if (status === 'DRAFT') return false;
    const hasProvider = Boolean(b.providerId || b.providerName || b.providerUniqueId);
    if (status === 'PENDING' && !hasProvider) return false;
    return true;
  });

  const completed = validBookings.filter((booking) => booking.status === 'COMPLETED').length;
  const active = validBookings.filter(
    (booking) =>
      ![
        'COMPLETED',
        'CUSTOMER_CANCELLED',
        'CANCELLED',
        'PROVIDER_CANCELLED',
        'PROVIDER_REJECTED',
        'REJECTED',
      ].includes(booking.status)
  ).length;
  const recent = [...validBookings]
    .sort((a, b) => new Date(b.createdAt || b.bookingDate) - new Date(a.createdAt || a.bookingDate))
    .slice(0, 4);
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : 'Verified Member';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const initials = (profile.name || 'Customer').charAt(0).toUpperCase();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto max-w-6xl flex-1 space-y-6 px-4 py-8 lg:px-8 animate-fadeIn">
        {/* Hero Card */}
        <div className="flex flex-col gap-5 rounded-3xl bg-[#14213D] p-6 sm:p-8 text-white shadow-xl sm:flex-row sm:items-center sm:justify-between relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
          <div className="flex items-center gap-5 relative z-10">
            <div className="h-20 w-20 rounded-2xl bg-[#2563EB] border-2 border-white/20 flex items-center justify-center text-3xl font-extrabold shrink-0">
              {initials}
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#F59E0B]">
                Customer Account
              </p>
              <h1 className="mt-0.5 text-2xl font-extrabold">{profile.name || 'Your Account'}</h1>
              <p className="mt-1 text-xs text-slate-300">Member • {memberSince}</p>
              <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-[#16A34A]/20 px-3 py-0.5 text-[11px] font-bold text-emerald-200">
                <ShieldCheck size={13} /> Verified Profile
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 relative z-10">
            <button
              type="button"
              onClick={openEditor}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <Pencil size={14} /> Edit Profile
            </button>
            <Link
              to="/customer/bookings"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2.5 text-xs font-bold text-white transition"
            >
              My Bookings <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Total Bookings"
            value={validBookings.length}
            hint="All scheduled appointments"
            icon={CalendarDays}
            accent="blue"
            onClick={() => navigate('/customer/bookings')}
          />
          <StatCard
            label="Completed Services"
            value={completed}
            hint="Finished jobs"
            icon={ClipboardCheck}
            accent="green"
            onClick={() => navigate('/customer/bookings')}
          />
          <StatCard
            label="Saved Addresses"
            value={addresses.length}
            hint="Ready for checkout"
            icon={MapPin}
            accent="amber"
            onClick={() => navigate('/customer/addresses')}
          />
        </div>

        {/* Two Columns */}
        <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">Personal Information</h2>
                <p className="mt-0.5 text-xs text-[#64748B]">Contact details shared for service coordination</p>
              </div>
              <span className="rounded-xl bg-blue-50 p-2.5 text-[#2563EB]">
                <User size={18} />
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <InfoItem icon={User} label="Full Name" value={profile.name} />
              <InfoItem icon={Mail} label="Email Address" value={profile.email} />
              <InfoItem icon={Phone} label="Phone Number" value={profile.phone || profile.phoneNumber} />
              <InfoItem
                icon={MapPin}
                label="Saved Locations"
                value={`${addresses.length} saved address${addresses.length === 1 ? '' : 'es'}`}
              />
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/customer/addresses"
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                Manage Addresses
              </Link>
              <Link
                to="/customer/reviews"
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                My Reviews
              </Link>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">Preferences & Security</h2>
                <p className="mt-0.5 text-xs text-[#64748B]">Account session & alerts</p>
              </div>
              <Settings2 size={18} className="text-[#64748B]" />
            </div>
            <div className="divide-y divide-slate-100">
              <Link to="/customer/notifications" className="flex items-center gap-3 py-4 hover:bg-[#F8FAFC] px-2 rounded-xl transition">
                <Bell className="text-[#2563EB]" size={18} />
                <div className="flex-1">
                  <p className="text-sm font-bold text-[#0F172A]">Notifications</p>
                  <p className="text-xs text-[#64748B]">Booking status & appointment updates</p>
                </div>
                <ArrowUpRight size={15} className="text-[#64748B]" />
              </Link>
              <div className="flex items-center gap-3 py-4 px-2">
                <ShieldCheck className="text-[#16A34A]" size={18} />
                <div className="flex-1">
                  <p className="text-sm font-bold text-[#0F172A]">Account Security</p>
                  <p className="text-xs text-[#64748B]">JWT-protected session active</p>
                </div>
                <span className="text-xs font-bold text-[#16A34A]">Protected</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 py-4 px-2 text-left text-[#DC2626] hover:bg-red-50/70 rounded-xl transition"
              >
                <LogOut size={18} />
                <div className="flex-1">
                  <p className="text-sm font-bold">Sign Out</p>
                  <p className="text-xs text-red-400">End session on this device</p>
                </div>
                <ArrowUpRight size={15} />
              </button>
            </div>
          </section>
        </div>

        {/* Recent Bookings */}
        <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0F172A]">Recent Activity</h2>
              <p className="mt-0.5 text-xs text-[#64748B]">Latest service requests and completions</p>
            </div>
            <Link to="/customer/bookings" className="text-xs font-bold text-[#2563EB] hover:underline">
              All bookings →
            </Link>
          </div>
          {recent.length ? (
            <div className="divide-y divide-slate-100">
              {recent.map((booking) => (
                <Link
                  key={booking.bookingUniqueId}
                  to={`/customer/bookings/${booking.bookingUniqueId}/track`}
                  className="flex items-center gap-4 py-4 hover:bg-[#F8FAFC] px-2 rounded-xl transition"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#2563EB]">
                    <ClipboardCheck size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#0F172A]">
                      {booking.serviceName || 'Home service'}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      {booking.bookingDate || 'Date pending'}
                      {booking.providerName ? ` · ${booking.providerName}` : ''}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#F8FAFC] border border-slate-200 px-3 py-1 text-[11px] font-bold text-[#14213D]">
                    {String(booking.status || 'REQUESTED').replaceAll('_', ' ')}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/70 p-6 text-center space-y-2">
              <p className="font-bold text-[#0F172A] text-sm">Your booking history will appear here</p>
              <p className="text-xs text-[#64748B]">
                {active ? `${active} service currently active` : 'Book a trusted local specialist anytime.'}
              </p>
              <Link
                to="/services"
                className="mt-2 inline-flex rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-bold text-white"
              >
                Explore Services
              </Link>
            </div>
          )}
        </section>
      </main>

      <Footer />

      <Modal
        open={editing}
        onClose={() => setEditing(false)}
        title="Edit Personal Profile"
        subtitle="Keep your contact details current for technician updates"
      >
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-[#0F172A]">
              First Name
              <input
                required
                value={editForm.firstName}
                onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm font-normal focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </label>
            <label className="text-xs font-bold text-[#0F172A]">
              Last Name
              <input
                value={editForm.lastName}
                onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm font-normal focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </label>
          </div>
          <label className="block text-xs font-bold text-[#0F172A]">
            Phone Number
            <input
              required
              value={editForm.phoneNumber}
              onChange={(e) => setEditForm({ ...editForm, phoneNumber: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm font-normal focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </label>
          <label className="block text-xs font-bold text-[#0F172A]">
            Email Address
            <input
              readOnly
              value={profile.email || ''}
              className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm font-normal text-[#64748B]"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-[#64748B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-5 py-2.5 text-xs font-bold text-white"
            >
              <Save size={14} /> {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
