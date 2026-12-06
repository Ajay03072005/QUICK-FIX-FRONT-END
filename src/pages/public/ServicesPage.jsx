import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  ChevronRight,
  ArrowUpDown,
  Tag,
  Clock,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import StarRating from '../../components/common/StarRating';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { serviceApi } from '../../api/serviceApi';
import { useBooking } from '../../context/BookingContext';
import { getServiceVisual, getPricingModelMeta } from '../../utils/serviceVisuals';

export default function ServicesPage() {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [selectedModel, setSelectedModel] = useState('ALL');
  const [sortBy, setSortBy] = useState('DEFAULT');
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { updateDraft } = useBooking();

  useEffect(() => {
    setSearchTerm(searchParams.get('search') || '');
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      serviceApi.getCategories().catch(() => []),
      serviceApi.getAllServices().catch(() => []),
    ])
      .then(([cats, srvs]) => {
        setCategories(Array.isArray(cats) ? cats : []);
        setServices(Array.isArray(srvs) ? srvs : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const pricingModels = ['ALL', 'FIXED', 'OPTIONS', 'PER_UNIT', 'HOURLY', 'PACKAGE', 'QUOTATION'];

  const filteredServices = services
    .filter((srv) => {
      const query = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !query ||
        (srv.name || '').toLowerCase().includes(query) ||
        (srv.shortDescription || '').toLowerCase().includes(query) ||
        (srv.categoryName || '').toLowerCase().includes(query);
      const matchesCat =
        selectedCat === 'ALL' ||
        srv.categoryId === selectedCat ||
        srv.categoryName === selectedCat;
      const matchesModel =
        selectedModel === 'ALL' || (srv.pricingModel || 'FIXED') === selectedModel;
      return matchesSearch && matchesCat && matchesModel;
    })
    .sort((a, b) => {
      if (sortBy === 'PRICE_LOW_HIGH') return (a.startingPrice || 0) - (b.startingPrice || 0);
      if (sortBy === 'PRICE_HIGH_LOW') return (b.startingPrice || 0) - (a.startingPrice || 0);
      if (sortBy === 'NAME_A_Z') return (a.name || '').localeCompare(b.name || '');
      return 0;
    });

  const handleBookQuick = (srv) => {
    updateDraft({
      service: srv,
      serviceCharge: srv.startingPrice || 249,
      pricingModel: srv.pricingModel || 'FIXED',
    });
    navigate(`/services/${srv.uniqueId}`);
  };

  const renderPrice = (srv) => {
    const model = srv.pricingModel || 'FIXED';
    if (model === 'QUOTATION') {
      return (
        <div>
          <span className="text-[10px] font-bold uppercase text-[#64748B] block">Estimate</span>
          <span className="text-xs font-extrabold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 inline-block mt-0.5">
            Custom Quote
          </span>
        </div>
      );
    }
    if (model === 'HOURLY') {
      return (
        <div>
          <span className="text-[10px] font-bold uppercase text-[#64748B] block">Hourly Rate</span>
          <span className="text-lg font-extrabold text-[#14213D] tabular-nums">
            ₹{srv.startingPrice > 0 ? srv.startingPrice : 500}
            <span className="text-xs text-[#64748B] font-semibold">/hr</span>
          </span>
        </div>
      );
    }
    if (model === 'PER_UNIT') {
      return (
        <div>
          <span className="text-[10px] font-bold uppercase text-[#64748B] block">Rate Based</span>
          <span className="text-sm font-extrabold text-[#14213D]">Per Unit / Area</span>
        </div>
      );
    }
    return (
      <div>
        <span className="text-[10px] font-bold uppercase text-[#64748B] block">Starts from</span>
        <span className="text-lg font-extrabold text-[#14213D] tabular-nums">
          ₹{srv.startingPrice > 0 ? srv.startingPrice : 249}
        </span>
      </div>
    );
  };

  const hasActiveFilters = searchTerm || selectedCat !== 'ALL' || selectedModel !== 'ALL';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      {/* Top Discovery Banner */}
      <section className="bg-[#14213D] text-white py-10 border-b border-white/10">
        <div className="container mx-auto px-4 lg:px-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2563EB]/25 border border-blue-400/30 text-[11px] font-bold uppercase tracking-wider text-blue-200">
                <Sparkles className="w-3 h-3 text-[#F59E0B]" /> Complete Catalogue
              </span>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                Verified Home & Maintenance Services
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
                Transparent dynamic pricing models, clear scope checklists, and vetted specialists ready for instant scheduling.
              </p>
            </div>
            <Link
              to="/find-nearby"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition shrink-0"
            >
              Switch to Nearby Map →
            </Link>
          </div>

          {/* Search & Sort Controls */}
          <div className="bg-white p-2 rounded-2xl shadow-lg flex flex-col md:flex-row items-stretch md:items-center gap-2">
            <div className="relative flex-1 flex items-center">
              <Search className="w-4 h-4 text-[#64748B] ml-3 shrink-0" />
              <input
                type="text"
                placeholder="Search service name, category, or repair type..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full py-2.5 px-3 text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="p-1.5 mr-1 text-[#64748B] hover:text-[#0F172A]"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 border-t md:border-t-0 md:border-l border-slate-200 pt-2 md:pt-0 md:pl-3 px-2">
              <ArrowUpDown className="w-4 h-4 text-[#2563EB] shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="text-xs font-bold text-[#0F172A] bg-transparent py-2 focus:outline-none"
                aria-label="Sort services"
              >
                <option value="DEFAULT">Recommended</option>
                <option value="PRICE_LOW_HIGH">Price: Low to High</option>
                <option value="PRICE_HIGH_LOW">Price: High to Low</option>
                <option value="NAME_A_Z">Alphabetical (A–Z)</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6 animate-fadeIn">
        {/* Filter Bars */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 space-y-3">
          {/* Categories */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1 shrink-0 mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Category:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCat('ALL')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                selectedCat === 'ALL'
                  ? 'bg-[#14213D] text-white'
                  : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A] border border-slate-200'
              }`}
            >
              All ({services.length})
            </button>
            {categories.map((cat) => {
              const key = cat.uniqueId || cat.id || cat.name;
              const active = selectedCat === key;
              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => setSelectedCat(key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                    active
                      ? 'bg-[#14213D] text-white'
                      : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A] border border-slate-200'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Pricing Model Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-slate-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1 shrink-0 mr-1">
              <Tag className="w-3.5 h-3.5" /> Pricing:
            </span>
            {pricingModels.map((model) => {
              const active = selectedModel === model;
              const label = model === 'ALL' ? 'All Models' : getPricingModelMeta(model).label;
              return (
                <button
                  type="button"
                  key={model}
                  onClick={() => setSelectedModel(model)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition ${
                    active
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {label}
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCat('ALL');
                  setSelectedModel('ALL');
                }}
                className="ml-auto text-xs font-bold text-[#DC2626] hover:underline whitespace-nowrap"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between text-xs text-[#64748B]">
          <span>
            Showing <strong className="text-[#0F172A] tabular-nums">{filteredServices.length}</strong> services
          </span>
        </div>

        {/* Service Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            <CardSkeleton count={8} />
          </div>
        ) : filteredServices.length === 0 ? (
          <EmptyState
            title="No services match your filters"
            description="Try clearing your search keywords or switching pricing model filters to view all available Quick-Fix services."
            actionLabel="Reset All Filters"
            onAction={() => {
              setSearchTerm('');
              setSelectedCat('ALL');
              setSelectedModel('ALL');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredServices.map((srv) => {
              const visual = getServiceVisual(srv.name, srv.categoryName);
              const Icon = visual.icon;
              const pricingMeta = getPricingModelMeta(srv.pricingModel);

              return (
                <div
                  key={srv.uniqueId}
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

                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        {srv.categoryName || visual.label}
                      </span>
                      <Link to={`/services/${srv.uniqueId}`}>
                        <h3 className="text-base font-extrabold text-[#0F172A] group-hover:text-[#2563EB] transition line-clamp-1">
                          {srv.name}
                        </h3>
                      </Link>
                      <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                        {srv.shortDescription || visual.guidance}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-1">
                      <StarRating rating={srv.rating || 4.8} />
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3 text-[#2563EB]" /> {srv.estimatedDuration || visual.duration}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    {renderPrice(srv)}
                    <button
                      type="button"
                      onClick={() => handleBookQuick(srv)}
                      className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold shadow-xs transition active:scale-[0.98] inline-flex items-center gap-1"
                    >
                      Configure <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
