import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  MapPin,
  Wrench,
  Phone,
  Mail,
  Award,
  Clock3,
  BriefcaseBusiness,
  CalendarDays,
  ArrowUpRight,
  UserRound,
  Star,
  Pencil,
  Save,
} from 'lucide-react';
import ProviderPortalNav from '../../components/provider/ProviderPortalNav';
import Footer from '../../components/common/Footer';
import StarRating from '../../components/common/StarRating';
import { Modal, StatCard } from '../../components/ui/UiPrimitives';
import LocationPickerMap from '../../components/map/LocationPickerMap';
import { useAuth } from '../../context/AuthContext';
import { providerApi } from '../../api/providerApi';
import { bookingApi } from '../../api/bookingApi';
import { reviewApi } from '../../api/reviewApi';
import { useNotification } from '../../context/NotificationContext';
import { applyPickedLocationToForm, composeAddressLine1, geocodeAddress } from '../../utils/addressGeocoding';

const formatServiceName = (name) => {
  if (!name) return '';
  return name
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
};

const Detail = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-4">
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-[#2563EB] border border-slate-200/60">
      <Icon size={18} />
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">{label}</p>
      <p className="mt-1 text-xs sm:text-sm font-bold text-[#0F172A] break-words">
        {value || 'Not provided'}
      </p>
    </div>
  </div>
);

export default function ProviderProfilePage() {
  const { user } = useAuth();
  const [provider, setProvider] = useState(user || {});
  const [bookings, setBookings] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [addressEditorOpen, setAddressEditorOpen] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressForm, setAddressForm] = useState({
    addressType: 'SERVICE',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    country: 'India',
    postalCode: '',
    latitude: '',
    longitude: '',
  });
  const { showToast } = useNotification();

  useEffect(() => {
    if (!user?.providerUniqueId) return;
    providerApi
      .getProviderById(user.providerUniqueId)
      .then((data) => setProvider({ ...user, ...data }))
      .catch(() => {});
    bookingApi.getProviderBookings(user.providerUniqueId).then(setBookings).catch(() => setBookings([]));
    providerApi
      .getSchedule(user.providerUniqueId)
      .then((data) => setSchedule(Array.isArray(data) ? data : []))
      .catch(() => setSchedule([]));
    reviewApi
      .getProviderReviews(user.providerUniqueId)
      .then((data) => setReviews(Array.isArray(data) ? data : []))
      .catch(() => setReviews([]));
  }, [user]);

  const handleMapLocationPicked = useCallback((picked) => {
    setAddressForm((current) => applyPickedLocationToForm(current, picked));
  }, []);

  const isAvailable = ['AVAILABLE_NOW', 'AVAILABLE_TODAY'].includes(provider.availability);
  const completed = bookings.filter((booking) => booking.status === 'COMPLETED').length;
  const categories = [
    ...new Set(
      (provider.services || [])
        .map((service) => (typeof service === 'string' ? service : service.name))
        .filter(Boolean)
    ),
  ];
  const recent = [...bookings]
    .sort((a, b) => new Date(b.createdAt || b.bookingDate) - new Date(a.createdAt || a.bookingDate))
    .slice(0, 4);
  const availabilityDays = schedule.filter((item) => item.isWorkingDay ?? item.workingDay).length;

  const toggleAvailability = async () => {
    const nextState = !isAvailable;
    try {
      await providerApi.updateAvailability(
        user?.providerUniqueId || user?.id,
        nextState ? 'AVAILABLE_NOW' : 'OFFLINE'
      );
      setProvider((prev) => ({
        ...prev,
        availability: nextState ? 'AVAILABLE_NOW' : 'OFFLINE',
      }));
      showToast(
        `Status updated: ${nextState ? 'ONLINE (Ready for bookings)' : 'OFFLINE (Paused)'}`,
        'success'
      );
    } catch {
      showToast('Could not update dispatch status. Please try again.', 'error');
    }
  };

  const openAddressEditor = () => {
    const address = provider.primaryAddress || {};
    setAddressForm({
      addressType: address.addressType || 'SERVICE',
      doorNo: '',
      addressLine1: address.addressLine1 || '',
      addressLine2: address.addressLine2 || '',
      city: address.city || '',
      state: address.state || '',
      country: address.country || 'India',
      postalCode: address.postalCode || '',
      latitude: address.latitude ?? '',
      longitude: address.longitude ?? '',
    });
    setAddressEditorOpen(true);
  };

  const savePrimaryAddress = async (event) => {
    event.preventDefault();
    if (!user?.providerUniqueId) return;
    setSavingAddress(true);
    try {
      const payload = {
        ...addressForm,
        addressLine1: composeAddressLine1(addressForm.doorNo, addressForm.addressLine1),
      };
      const lat = Number(payload.latitude);
      const lng = Number(payload.longitude);
      const coordinates =
        Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0
          ? { latitude: lat, longitude: lng }
          : await geocodeAddress(payload);
      const saved = await providerApi.updatePrimaryAddress(user.providerUniqueId, {
        ...payload,
        ...coordinates,
      });
      const primaryAddress = {
        ...payload,
        primary: true,
        latitude: Number(saved.latitude),
        longitude: Number(saved.longitude),
      };
      setProvider((current) => ({
        ...current,
        primaryAddress,
        addresses: [primaryAddress],
        address: [
          payload.addressLine1,
          payload.addressLine2,
          payload.city,
          payload.state,
          payload.postalCode,
        ]
          .filter(Boolean)
          .join(', '),
      }));
      setAddressEditorOpen(false);
      showToast('Service zone address saved!', 'success');
    } catch {
      showToast('Could not verify that address. Check city and PIN code.', 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const providerName = provider.providerName || provider.name || 'Service Partner';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <ProviderPortalNav />

      <main className="container mx-auto max-w-6xl px-4 lg:px-8 py-8 flex-1 space-y-6 animate-fadeIn">
        {/* Hero Card */}
        <div className="bg-[#14213D] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
          <div className="flex items-center gap-5 relative z-10">
            <div className="w-20 h-20 rounded-2xl bg-[#2563EB] flex items-center justify-center text-3xl font-extrabold border-2 border-white/20 shrink-0">
              {providerName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold">{providerName}</h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#16A34A]/20 text-emerald-200 border border-emerald-400/30">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified Pro
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {provider.email} • ID: <span className="font-mono">{provider.providerUniqueId || user?.providerUniqueId}</span>
              </p>
              <div className="mt-2">
                <StarRating rating={provider.rating || 4.8} reviewCount={reviews.length || provider.reviewCount || 0} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 relative z-10">
            <button
              type="button"
              onClick={toggleAvailability}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition ${
                isAvailable
                  ? 'bg-[#16A34A] border-emerald-400 text-white'
                  : 'bg-white/10 border-white/20 text-slate-200'
              }`}
            >
              {isAvailable ? '● Online (Available)' : '○ Offline'}
            </button>
            <button
              type="button"
              onClick={openAddressEditor}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white inline-flex items-center gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5" /> Service Zone
            </button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Completed Jobs" value={completed} icon={BriefcaseBusiness} accent="green" />
          <StatCard label="Customer Reviews" value={reviews.length} icon={Star} accent="amber" />
          <StatCard label="Working Days/Wk" value={availabilityDays || 6} icon={Clock3} accent="blue" />
          <StatCard label="Offered Services" value={categories.length} icon={Wrench} accent="navy" />
        </div>

        {/* Details & Services */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-[#0F172A]">Business & Contact Details</h2>
              <button
                type="button"
                onClick={openAddressEditor}
                className="text-xs font-bold text-[#2563EB] hover:underline"
              >
                Edit Base Address
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Detail icon={UserRound} label="Business Name" value={providerName} />
              <Detail icon={Mail} label="Email" value={provider.email} />
              <Detail icon={Phone} label="Phone" value={provider.phone || provider.phoneNumber} />
              <Detail icon={MapPin} label="Coverage Hub" value={provider.address} />
            </div>

            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">
                  Authorized Specialties
                </h3>
                <Link
                  to="/provider/services/discover"
                  className="text-xs font-bold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                >
                  Expand Services <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {categories.length === 0 ? (
                  <span className="text-xs text-[#64748B]">Apply for services in Discovery to get approved.</span>
                ) : (
                  categories.map((cat) => (
                    <span
                      key={cat}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 text-[#14213D] border border-blue-200 text-xs font-bold"
                    >
                      {formatServiceName(cat)}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#F59E0B]" /> Recent Feedback & Jobs
              </h2>
              <Link to="/provider/history" className="text-xs font-bold text-[#2563EB] hover:underline">
                Full History
              </Link>
            </div>

            {reviews.length > 0 ? (
              <div className="space-y-3">
                {reviews.slice(0, 3).map((rev, i) => (
                  <div key={rev.uniqueId || i} className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0F172A]">{rev.customerName || 'Customer'}</span>
                      <StarRating rating={rev.rating} />
                    </div>
                    {rev.comment && <p className="text-xs text-[#64748B]">"{rev.comment}"</p>}
                  </div>
                ))}
              </div>
            ) : recent.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {recent.map((job) => (
                  <div key={job.bookingUniqueId} className="py-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-[#0F172A]">{job.serviceName}</p>
                      <p className="text-[#64748B] flex items-center gap-1 mt-0.5">
                        <CalendarDays className="w-3 h-3" /> {job.bookingDate}
                      </p>
                    </div>
                    <span className="font-extrabold text-[#16A34A] tabular-nums">₹{job.totalPrice}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#64748B] py-6 text-center">
                No completed jobs or customer reviews yet.
              </p>
            )}
          </div>
        </div>
      </main>

      <Modal
        open={addressEditorOpen}
        maxWidth="max-w-2xl"
        onClose={() => setAddressEditorOpen(false)}
        title="Update Primary Service Zone Address"
        subtitle="Pin your workshop or starting point on the map for accurate distance & tracking"
      >
        <form onSubmit={savePrimaryAddress} className="space-y-4">
          <LocationPickerMap
            initialLatitude={addressForm.latitude}
            initialLongitude={addressForm.longitude}
            autoDetectOnMount={!Number.isFinite(Number(addressForm.latitude)) || !addressForm.addressLine1}
            onSelectLocation={handleMapLocationPicked}
            height="220px"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              placeholder="Door / Flat / Workshop No."
              value={addressForm.doorNo || ''}
              onChange={(e) => setAddressForm({ ...addressForm, doorNo: e.target.value })}
              className="p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <input
              type="text"
              required
              placeholder="Street / Road / Main Road *"
              value={addressForm.addressLine1}
              onChange={(e) => setAddressForm({ ...addressForm, addressLine1: e.target.value })}
              className="sm:col-span-2 p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <input
            type="text"
            placeholder="Area / Landmark"
            value={addressForm.addressLine2}
            onChange={(e) => setAddressForm({ ...addressForm, addressLine2: e.target.value })}
            className="w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <div className="grid grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              placeholder="City *"
              value={addressForm.city}
              onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
              className="w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <input
              type="text"
              required
              placeholder="State *"
              value={addressForm.state}
              onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
              className="w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <input
              type="text"
              required
              placeholder="PIN *"
              value={addressForm.postalCode}
              onChange={(e) => setAddressForm({ ...addressForm, postalCode: e.target.value })}
              className="w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddressEditorOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#64748B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAddress}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {savingAddress ? 'Saving...' : 'Save Address'}
            </button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}
