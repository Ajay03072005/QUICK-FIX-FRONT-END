import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Search,
  ArrowRight,
  ShieldCheck,
  Clock,
  CheckCircle2,
  ChevronRight,
  Star,
  Award,
  Sparkles,
  Navigation,
  BadgeCheck,
  Tag,
} from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import StarRating from '../../components/common/StarRating';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { serviceApi } from '../../api/serviceApi';
import { providerApi } from '../../api/providerApi';
import { useCity } from '../../context/CityContext';
import { getServiceVisual, getPricingModelMeta } from '../../utils/serviceVisuals';
import heroServicesImg from '../../assets/hero-services.jpg';

export default function LandingPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [nearbyProviders, setNearbyProviders] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingProviders, setLoadingProviders] = useState(true);

  const navigate = useNavigate();
  const { currentCity, cityMeta, cities, selectCity } = useCity();

  useEffect(() => {
    Promise.all([
      serviceApi.getAllServices().catch(() => []),
      serviceApi.getCategories().catch(() => []),
    ])
      .then(([srvs, cats]) => {
        setServices(srvs);
        setCategories(cats);
      })
      .finally(() => setLoadingServices(false));
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingProviders(true);
    providerApi
      .getNearbyProviders({
        latitude: cityMeta.lat,
        longitude: cityMeta.lng,
        radiusKm: 50,
      })
      .then((list) => {
        if (active) setNearbyProviders(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setNearbyProviders([]);
      })
      .finally(() => {
        if (active) setLoadingProviders(false);
      });
    return () => {
      active = false;
    };
  }, [cityMeta.lat, cityMeta.lng]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowSuggestions(false);
    navigate(`/services?search=${encodeURIComponent(searchTerm.trim())}`);
  };

  const searchSuggestions = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return services.slice(0, 5);
    return services
      .filter(
        (s) =>
          (s.name || '').toLowerCase().includes(q) ||
          (s.categoryName || '').toLowerCase().includes(q) ||
          (s.shortDescription || '').toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [searchTerm, services]);

  const fallbackCategories = [
    { name: 'Electrical & Wiring', query: 'electrical', count: 'Switches, Fans, Panels' },
    { name: 'Plumbing & Leaks', query: 'plumbing', count: 'Taps, Pipes, Drains' },
    { name: 'AC & Cooling', query: 'ac', count: 'Jet Wash, Gas Refill' },
    { name: 'Home Cleaning', query: 'cleaning', count: 'Deep Kitchen & Bath' },
    { name: 'Carpentry', query: 'carpentry', count: 'Doors, Locks, Hinges' },
    { name: 'Appliance Care', query: 'appliance', count: 'Washer, Fridge, RO' },
    { name: 'Painting & Walls', query: 'painting', count: 'Interior & Waterproof' },
    { name: 'Pest Control', query: 'pest', count: 'Safe Odorless Gel' },
  ];

  const categoryCards =
    categories.length > 0
      ? categories.slice(0, 8).map((c) => ({
          id: c.uniqueId || c.id || c.name,
          name: c.name,
          query: c.name,
          count:
            c.description ||
            `${services.filter((s) => s.categoryId === c.uniqueId || s.categoryName === c.name).length || 'Multiple'} verified services`,
        }))
      : fallbackCategories;

  const popularServices = services.slice(0, 8);
  const featuredProviders = nearbyProviders.slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      {/* HERO SECTION */}
      <section className="relative bg-white border-b border-slate-200/80 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#2563EB_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.04] pointer-events-none" />
        <div className="container mx-auto px-4 lg:px-8 py-12 lg:py-16 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Hero Left */}
            <div className="lg:col-span-7 space-y-6 animate-fadeIn">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#14213D]/6 border border-slate-200 text-xs font-bold text-[#14213D]">
                <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                <span>Verified Local Experts • Live Tracking • Clear Rates</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#14213D] leading-[1.12] tracking-tight">
                Trusted Home Services, <br className="hidden sm:inline" />
                <span className="text-[#2563EB]">Delivered on Time.</span>
              </h1>

              <p className="text-sm sm:text-base text-[#64748B] max-w-xl leading-relaxed">
                Compare background-verified technicians nearby, preview authoritative upfront pricing, and track arrival live to your doorstep in {cityMeta.short}.
              </p>

              {/* Location + Search Bar */}
              <div className="relative max-w-2xl">
                <form
                  onSubmit={handleSearchSubmit}
                  className="bg-white p-2 rounded-2xl border border-slate-200 shadow-lg shadow-[#14213D]/6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                >
                  {/* City Selector inside Search */}
                  <div className="flex items-center gap-2 px-3 py-2.5 bg-[#F8FAFC] rounded-xl border border-slate-200/80 sm:w-44 shrink-0">
                    <MapPin className="w-4 h-4 text-[#F59E0B] shrink-0" />
                    <select
                      value={currentCity}
                      onChange={(e) => selectCity(e.target.value)}
                      className="w-full bg-transparent text-xs font-bold text-[#0F172A] focus:outline-none truncate"
                      aria-label="Select city"
                    >
                      {cities.map((c) => (
                        <option key={c.name} value={c.name}>
                          {c.short}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Search Input */}
                  <div className="relative flex-1 flex items-center">
                    <Search className="w-4 h-4 text-[#64748B] ml-2.5 shrink-0" />
                    <input
                      type="text"
                      placeholder="Search AC service, electrician, plumbing, cleaning..."
                      value={searchTerm}
                      onFocus={() => setShowSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setShowSuggestions(true);
                      }}
                      className="w-full py-2.5 px-3 text-sm font-medium text-[#0F172A] placeholder:text-[#64748B]/70 focus:outline-none bg-transparent"
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition active:scale-[0.98] flex items-center justify-center gap-1.5 shrink-0"
                  >
                    Search <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {/* Live Autocomplete Suggestions */}
                {showSuggestions && searchSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-slate-200 shadow-2xl p-2 z-30 animate-dropdown-in">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                      {searchTerm ? 'Matching Services' : 'Popular Right Now'}
                    </div>
                    {searchSuggestions.map((srv) => {
                      const vis = getServiceVisual(srv.name, srv.categoryName);
                      const Icon = vis.icon;
                      return (
                        <button
                          key={srv.uniqueId}
                          type="button"
                          onMouseDown={() => navigate(`/services/${srv.uniqueId}`)}
                          className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-[#F8FAFC] transition text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${vis.iconBg}`}>
                              <Icon className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#0F172A] truncate">{srv.name}</p>
                              <p className="text-[11px] text-[#64748B] truncate">{srv.categoryName || vis.label}</p>
                            </div>
                          </div>
                          <span className="text-xs font-bold text-[#2563EB] shrink-0 ml-3 tabular-nums">
                            {srv.pricingModel === 'QUOTATION' ? 'Quote' : `From ₹${srv.startingPrice || 249}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Quick Trending Pills */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[#64748B]">Trending:</span>
                {['AC Service', 'Electrician', 'Plumbing', 'Deep Cleaning'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => navigate(`/services?search=${encodeURIComponent(term)}`)}
                    className="px-3 py-1.5 rounded-full bg-[#F8FAFC] hover:bg-blue-50 text-[#14213D] hover:text-[#2563EB] font-semibold border border-slate-200 transition"
                  >
                    {term}
                  </button>
                ))}
                <Link
                  to="/find-nearby"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold hover:bg-amber-100 transition"
                >
                  <Navigation className="w-3 h-3 text-[#F59E0B]" /> Explore Live Map
                </Link>
              </div>
            </div>

            {/* Hero Right Visual */}
            <div className="lg:col-span-5">
              <div className="relative bg-[#F8FAFC] rounded-3xl border border-slate-200/90 p-3 shadow-xl shadow-[#14213D]/8">
                <img
                  src={heroServicesImg}
                  alt="Quick-Fix verified specialists performing home electrical, plumbing, cleaning, and AC servicing"
                  className="w-full h-auto rounded-2xl object-cover"
                />

                {/* Floating Stat Badges */}
                <div className="hidden sm:flex items-center gap-2.5 bg-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-slate-200 shadow-lg absolute -bottom-4 left-6">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#F59E0B] flex items-center justify-center">
                    <Star className="w-4 h-4 fill-[#F59E0B]" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#0F172A] leading-none">4.9 / 5 Average</p>
                    <p className="text-[10px] text-[#64748B] mt-0.5">Background-checked Pros</p>
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-2 bg-[#14213D] text-white px-3.5 py-2 rounded-xl shadow-lg absolute top-6 -right-2 border border-white/10">
                  <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse" />
                  <span className="text-[11px] font-bold">Live Arrival Tracking</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICE CATEGORIES GRID */}
      <section className="container mx-auto px-4 lg:px-8 py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
              Browse Categories
            </span>
            <h2 className="text-2xl font-extrabold text-[#0F172A]">What do you need fixed today?</h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
          >
            View full catalogue <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5">
          {categoryCards.map((cat, idx) => {
            const visual = getServiceVisual(cat.name);
            const Icon = visual.icon;
            return (
              <Link
                key={cat.id || idx}
                to={`/services?search=${encodeURIComponent(cat.query || cat.name)}`}
                className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col items-center text-center gap-3 qf-card-hover group"
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${visual.iconBg}`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="space-y-0.5 min-w-0 w-full">
                  <h3 className="text-xs font-extrabold text-[#0F172A] truncate group-hover:text-[#2563EB] transition">
                    {cat.name}
                  </h3>
                  <p className="text-[10px] text-[#64748B] truncate">{cat.count}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* POPULAR SERVICES */}
      <section className="container mx-auto px-4 lg:px-8 pb-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">
              Most Booked
            </span>
            <h2 className="text-2xl font-extrabold text-[#0F172A]">Popular Services in {cityMeta.short}</h2>
          </div>
          <Link
            to="/services"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline"
          >
            Compare all services <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loadingServices ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <CardSkeleton count={4} />
          </div>
        ) : popularServices.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-[#64748B]">
            Explore services once the catalogue finishes loading or visit the{' '}
            <Link to="/services" className="text-[#2563EB] font-bold underline">
              Service Catalogue
            </Link>
            .
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {popularServices.map((srv) => {
              const visual = getServiceVisual(srv.name, srv.categoryName);
              const Icon = visual.icon;
              const pricingMeta = getPricingModelMeta(srv.pricingModel);
              return (
                <Link
                  key={srv.uniqueId}
                  to={`/services/${srv.uniqueId}`}
                  className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col justify-between gap-4 qf-card-hover group"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${visual.iconBg}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${pricingMeta.badge}`}
                      >
                        {pricingMeta.label}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-extrabold text-[#0F172A] group-hover:text-[#2563EB] transition line-clamp-1">
                        {srv.name}
                      </h3>
                      <p className="text-xs text-[#64748B] line-clamp-2 mt-1 leading-relaxed">
                        {srv.shortDescription || visual.guidance}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#64748B] block">
                        {srv.pricingModel === 'QUOTATION' ? 'Estimate' : 'Starts at'}
                      </span>
                      <span className="text-base font-extrabold text-[#14213D] tabular-nums">
                        {srv.pricingModel === 'QUOTATION'
                          ? 'Custom Quote'
                          : `₹${srv.startingPrice > 0 ? srv.startingPrice : 249}`}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F8FAFC] group-hover:bg-[#2563EB] text-[#14213D] group-hover:text-white text-xs font-bold border border-slate-200 group-hover:border-[#2563EB] transition">
                      Book <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* NEARBY AVAILABLE PROVIDERS */}
      <section className="bg-white border-y border-slate-200/80 py-12">
        <div className="container mx-auto px-4 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#16A34A]">
                Live Availability • {cityMeta.short}
              </span>
              <h2 className="text-2xl font-extrabold text-[#0F172A]">Recommended Technicians Near You</h2>
            </div>
            <Link
              to={`/find-nearby?lat=${cityMeta.lat}&lng=${cityMeta.lng}&location=${encodeURIComponent(cityMeta.name)}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#14213D] text-white text-xs font-bold hover:bg-[#1E3A8A] transition"
            >
              <MapPin className="w-3.5 h-3.5 text-[#F59E0B]" /> Open Map Discovery
            </Link>
          </div>

          {loadingProviders ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <CardSkeleton count={3} />
            </div>
          ) : featuredProviders.length === 0 ? (
            <div className="bg-[#F8FAFC] rounded-2xl border border-slate-200 p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Search by GPS for live technicians around you
                </h3>
                <p className="text-xs text-[#64748B] mt-1">
                  Open interactive map discovery to check instant provider proximity at your exact address.
                </p>
              </div>
              <Link
                to="/find-nearby"
                className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shrink-0"
              >
                Find Nearby Pros
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredProviders.map((prov) => {
                const isOnline = prov.availability === 'AVAILABLE_NOW';
                return (
                  <Link
                    key={prov.providerUniqueId || prov.id}
                    to={`/providers/${prov.providerUniqueId}`}
                    className="bg-[#F8FAFC] hover:bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 qf-card-hover group"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-[#14213D] text-white flex items-center justify-center font-extrabold text-base shrink-0">
                          {(prov.name || 'P').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-extrabold text-[#0F172A] truncate group-hover:text-[#2563EB] transition">
                              {prov.name}
                            </h3>
                            <BadgeCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
                          </div>
                          <p className="text-xs text-[#64748B] truncate">{prov.primaryService || 'Home Specialist'}</p>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                          isOnline
                            ? 'bg-emerald-50 text-[#16A34A] border-emerald-200'
                            : 'bg-slate-100 text-[#64748B] border-slate-200'
                        }`}
                      >
                        {isOnline ? 'Available' : 'Scheduled'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200/70">
                      <StarRating rating={prov.rating || 4.8} reviewCount={prov.completedJobs || 0} />
                      <span className="font-bold text-[#14213D] tabular-nums">
                        {prov.distance != null ? `${Number(prov.distance).toFixed(1)} km away` : 'Local Pro'}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* PROMOTIONAL SPLIT BANNER */}
      <section className="container mx-auto px-4 lg:px-8 py-12">
        <div className="bg-[#14213D] rounded-3xl p-7 sm:p-10 text-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-xl overflow-hidden relative">
          <div className="absolute -right-20 -bottom-20 w-72 h-72 rounded-full bg-[#2563EB]/20 blur-3xl pointer-events-none" />
          <div className="lg:col-span-8 space-y-3 relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-[#F59E0B] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" /> Quick-Fix Service Guarantee
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight">
              Authoritative Pricing & Background-Verified Craftsmanship
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Every service quote is locked before technician arrival, backed by live route tracking and server-verified digital receipts.
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3 relative z-10">
            <Link
              to="/services"
              className="px-5 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition"
            >
              Book a Service Now
            </Link>
            <Link
              to="/provider/register"
              className="px-5 py-3 bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm rounded-xl border border-white/15 transition"
            >
              Partner With Us
            </Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS & TRUST */}
      <section id="how-it-works" className="container mx-auto px-4 lg:px-8 pb-16 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
            Simple 3-Step Booking
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">How Quick-Fix Works</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              icon: Tag,
              title: 'Select Service & Options',
              desc: 'Pick a fixed fare, option checklist, unit metric, or package with instant itemized pricing.',
            },
            {
              step: '02',
              icon: MapPin,
              title: 'Compare Nearby Technicians',
              desc: 'View verified specialists on a live map sorted by proximity, rating, and arrival estimate.',
            },
            {
              step: '03',
              icon: Clock,
              title: 'Track Live & Pay Securely',
              desc: 'Follow your technician route in real time and pay seamlessly after inspection or completion.',
            },
          ].map((item) => (
            <div key={item.step} className="bg-white border border-slate-200/90 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center">
                  <item.icon className="w-5 h-5" />
                </div>
                <span className="text-2xl font-black text-slate-200 tabular-nums">{item.step}</span>
              </div>
              <h3 className="text-base font-extrabold text-[#0F172A]">{item.title}</h3>
              <p className="text-xs text-[#64748B] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div id="why-choose-us" className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
          {[
            { icon: ShieldCheck, title: 'ID & Trade Verified', desc: 'Compliance checks reviewed before onboarding' },
            { icon: Award, title: 'No Hidden Charges', desc: 'Base & distance travel fee shown upfront' },
            { icon: CheckCircle2, title: 'Verified Digital Invoices', desc: 'Downloadable Razorpay & GST-ready receipts' },
          ].map((trust, idx) => (
            <div key={idx} className="flex items-start gap-3 bg-white border border-slate-200/80 rounded-2xl p-4">
              <trust.icon className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-extrabold text-[#0F172A]">{trust.title}</h4>
                <p className="text-[11px] text-[#64748B] mt-0.5">{trust.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
}
