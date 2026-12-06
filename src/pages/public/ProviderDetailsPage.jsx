import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  MapPin,
  Star,
  Award,
  CheckCircle2,
  ArrowLeft,
  MessageSquare,
  Sparkles,
  Wrench,
  Calendar,
  Share2,
  AlertCircle,
} from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import StarRating from '../../components/common/StarRating';
import EmptyState from '../../components/common/EmptyState';
import { providerApi } from '../../api/providerApi';
import { serviceApi } from '../../api/serviceApi';
import { reviewApi } from '../../api/reviewApi';
import { useBooking } from '../../context/BookingContext';
import { useNotification } from '../../context/NotificationContext';
import { getServiceVisual } from '../../utils/serviceVisuals';

export default function ProviderDetailsPage() {
  const { uniqueId } = useParams();
  const [provider, setProvider] = useState(null);
  const [catalogueServices, setCatalogueServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const navigate = useNavigate();
  const { updateDraft } = useBooking();
  const { showToast } = useNotification();

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      providerApi.getProviderById(uniqueId),
      serviceApi.getAllServices().catch(() => []),
      reviewApi.getProviderReviews(uniqueId).catch(() => []),
    ])
      .then(([data, allServices, providerReviews]) => {
        if (!active) return;
        setProvider(data);
        setCatalogueServices(Array.isArray(allServices) ? allServices : []);
        setReviews(Array.isArray(providerReviews) ? providerReviews : []);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to locate or load this provider profile.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [uniqueId]);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      showToast('Profile link copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleSelectProvider = (specificService = null) => {
    if (!provider) return;
    const chosenService = specificService || (catalogueServices.length > 0 ? catalogueServices[0] : null);
    const serviceCharge =
      chosenService?.startingPrice && Number(chosenService.startingPrice) > 0
        ? Number(chosenService.startingPrice)
        : provider.startingPrice && Number(provider.startingPrice) > 0
        ? Number(provider.startingPrice)
        : 349;

    const distanceKm = Number(provider.distance ?? 5);
    const distanceCharge = Math.max(30, Math.round(distanceKm * 15));

    updateDraft({
      provider,
      ...(chosenService ? { service: chosenService } : {}),
      serviceCharge,
      distanceKm,
      distanceCharge,
    });

    navigate('/customer/select-address');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Header />
        <div className="container mx-auto px-4 py-32 text-center space-y-4 flex-1 flex flex-col justify-center items-center">
          <div className="w-10 h-10 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#64748B] font-semibold text-sm">Loading verified provider profile...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !provider) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Header />
        <main className="container mx-auto px-4 py-20 flex-1 flex flex-col items-center justify-center text-center">
          <div className="max-w-md bg-white p-8 rounded-2xl border border-slate-200 shadow-md space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-[#0F172A]">Provider Profile Unavailable</h1>
            <p className="text-xs text-[#64748B]">
              We could not locate the requested specialist record. Browse active nearby pros instead.
            </p>
            <Link
              to="/find-nearby"
              className="inline-block px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-xl transition"
            >
              Explore Nearby Providers
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const providerName = provider.providerName || provider.name || 'Verified Trade Specialist';
  const rating = Number(provider.rating) > 0 ? Number(provider.rating).toFixed(1) : '4.8';
  const reviewCount = reviews.length > 0 ? reviews.length : Number(provider.reviewCount) || 0;
  const experienceYears = provider.experienceYears || 5;
  const completedJobs = provider.completedJobs || 0;
  const startingRate = Number(provider.startingPrice) > 0 ? Number(provider.startingPrice) : 349;
  const isAvailable =
    provider.availability === 'AVAILABLE_NOW' || provider.availability === 'AVAILABLE_TODAY';

  const defaultServices =
    Array.isArray(provider.services) && provider.services.length > 0
      ? provider.services
      : [provider.primaryService || 'Home Maintenance'];

  const matchedCatalogueServices = catalogueServices.filter((s) =>
    defaultServices.some(
      (ds) =>
        String(ds).toLowerCase().includes(s.categoryName?.toLowerCase() || '') ||
        String(s.name).toLowerCase().includes(String(ds).toLowerCase()) ||
        String(s.categoryId).toLowerCase().includes(String(ds).toLowerCase())
    )
  );

  const displayServices =
    matchedCatalogueServices.length > 0 ? matchedCatalogueServices : catalogueServices.slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-8 max-w-6xl animate-fadeIn">
        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Link
            to="/find-nearby"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#2563EB] transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Nearby Providers
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-slate-200 px-3.5 py-2 rounded-xl shadow-xs transition"
          >
            <Share2 className="w-3.5 h-3.5" /> {copied ? 'Link Copied!' : 'Share Profile'}
          </button>
        </div>

        {/* Hero Profile Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="h-36 sm:h-44 bg-[#14213D] relative overflow-hidden">
            <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
            <div className="absolute top-4 right-4">
              <span
                className={`px-3 py-1 text-xs font-bold rounded-full flex items-center gap-1.5 border ${
                  isAvailable
                    ? 'bg-[#16A34A] text-white border-emerald-400/30'
                    : 'bg-slate-700 text-slate-200 border-slate-600'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isAvailable ? 'bg-white animate-pulse' : 'bg-slate-400'}`} />
                {isAvailable ? 'Available for Booking' : 'Scheduled / Busy'}
              </span>
            </div>
          </div>

          <div className="px-6 sm:px-8 pb-7 relative -mt-14 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-end gap-5">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-[#2563EB] text-white border-4 border-white shadow-lg flex items-center justify-center text-3xl font-extrabold shrink-0">
                {providerName.charAt(0).toUpperCase()}
              </div>

              <div className="space-y-1.5 pt-2 sm:pt-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
                    {providerName}
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-50 text-[#2563EB] text-xs font-bold rounded-full border border-blue-200">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified Partner
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                  <StarRating rating={rating} reviewCount={reviewCount} />
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#F59E0B]" /> {provider.address || 'Local Service Zone'}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleSelectProvider()}
              className="px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#2563EB]/20 transition active:scale-[0.98] inline-flex items-center justify-center gap-2 shrink-0"
            >
              <Sparkles className="w-4 h-4 text-[#F59E0B]" /> Book This Specialist
            </button>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-slate-100 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-[#F8FAFC]">
            <div className="p-4 text-center">
              <span className="text-[11px] font-bold uppercase text-[#64748B] block">Rating</span>
              <span className="text-lg font-extrabold text-[#0F172A] tabular-nums">{rating} ★</span>
            </div>
            <div className="p-4 text-center">
              <span className="text-[11px] font-bold uppercase text-[#64748B] block">Experience</span>
              <span className="text-lg font-extrabold text-[#0F172A] tabular-nums">{experienceYears}+ yrs</span>
            </div>
            <div className="p-4 text-center">
              <span className="text-[11px] font-bold uppercase text-[#64748B] block">Completed Jobs</span>
              <span className="text-lg font-extrabold text-[#0F172A] tabular-nums">{completedJobs}</span>
            </div>
            <div className="p-4 text-center">
              <span className="text-[11px] font-bold uppercase text-[#64748B] block">Base Visit Rate</span>
              <span className="text-lg font-extrabold text-[#2563EB] tabular-nums">₹{startingRate}</span>
            </div>
          </div>
        </div>

        {/* Two Column Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          {/* Left: Services & Qualifications */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
              <h2 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#2563EB]" /> Services Offered
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {displayServices.map((srv) => {
                  const vis = getServiceVisual(srv.name, srv.categoryName);
                  const SrvIcon = vis.icon;
                  return (
                    <div
                      key={srv.uniqueId}
                      className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${vis.iconBg}`}>
                          <SrvIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs font-extrabold text-[#0F172A] truncate">{srv.name}</h3>
                          <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                            Starts from ₹{srv.startingPrice || startingRate}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectProvider(srv)}
                        className="w-full py-2 rounded-lg bg-white hover:bg-[#2563EB] text-[#2563EB] hover:text-white border border-slate-200 hover:border-[#2563EB] text-xs font-bold transition"
                      >
                        Select & Schedule
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-3">
              <h2 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#F59E0B]" /> Verification & Standards
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#64748B]">
                {[
                  'Government ID & background verified',
                  'Carry standard calibrated tools',
                  'Transparent distance & base billing',
                  '30-day workmanship assurance',
                ].map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/70">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    <span className="font-medium text-[#0F172A]">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Customer Reviews */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#2563EB]" /> Verified Reviews
                </h2>
                <span className="text-xs font-bold text-[#64748B] tabular-nums">{reviews.length} total</span>
              </div>

              {reviews.length === 0 ? (
                <EmptyState
                  icon={Star}
                  title="No customer reviews yet"
                  description="Be one of the first customers to review this verified specialist after completing a booking."
                />
              ) : (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {reviews.map((rev, idx) => (
                    <div
                      key={rev.uniqueId || idx}
                      className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200/70 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-[#0F172A]">
                          {rev.customerName || 'Verified Customer'}
                        </span>
                        <StarRating rating={rev.rating} />
                      </div>
                      {rev.comment && (
                        <p className="text-xs text-[#64748B] leading-relaxed">"{rev.comment}"</p>
                      )}
                      <div className="flex items-center gap-1.5 text-[10px] text-[#64748B]">
                        <Calendar className="w-3 h-3" />
                        <span>{rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : 'Completed job'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
