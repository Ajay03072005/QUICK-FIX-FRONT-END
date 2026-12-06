import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Search,
  Clock,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  IndianRupee,
} from 'lucide-react';
import ProviderPortalNav from '../../components/provider/ProviderPortalNav';
import Footer from '../../components/common/Footer';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { providerApi } from '../../api/providerApi';
import { useAuth } from '../../context/AuthContext';
import { getServiceVisual } from '../../utils/serviceVisuals';

export default function ProviderServiceDiscoveryPage() {
  const { user } = useAuth();
  const [catalogue, setCatalogue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    providerApi
      .getCatalogueGuidance(user?.providerUniqueId)
      .then((data) => {
        if (!mounted) return;
        setCatalogue(Array.isArray(data) ? data : []);
        setError('');
      })
      .catch(() => {
        if (!mounted) return;
        setError('Unable to load service discovery catalogue. Please try again.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [user?.providerUniqueId]);

  const categories = useMemo(() => {
    const set = new Set();
    catalogue.forEach((item) => {
      if (item.categoryName) set.add(item.categoryName);
      else if (item.serviceType) set.add(item.serviceType.replaceAll('_', ' '));
    });
    return ['ALL', ...Array.from(set)];
  }, [catalogue]);

  const filteredCatalogue = useMemo(() => {
    return catalogue.filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchSearch =
        (item.serviceName || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.serviceType || '').toLowerCase().includes(q);

      const matchCategory =
        selectedCategory === 'ALL' ||
        item.categoryName === selectedCategory ||
        item.serviceType?.replaceAll('_', ' ') === selectedCategory;

      return matchSearch && matchCategory;
    });
  }, [catalogue, searchQuery, selectedCategory]);

  const getStatusBadge = (status) => {
    switch (String(status).toUpperCase()) {
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-[#16A34A] border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Approved
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
            <Clock className="w-3 h-3" /> Under Review
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-[#DC2626] border border-red-200">
            <AlertCircle className="w-3 h-3" /> Needs Attention
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F8FAFC] text-[#64748B] border border-slate-200">
            Eligible
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <ProviderPortalNav />

      <div className="bg-[#14213D] text-white py-9 px-4 lg:px-8 border-b border-white/10">
        <div className="container mx-auto max-w-6xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-[#F59E0B]">
            <Compass className="w-3.5 h-3.5" /> Partner Service Expansion
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Discover & Apply for Service Categories
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Inspect exact tool checklists, expected job scope, safety requirements, and payout brackets before submitting an authorization request.
          </p>
        </div>
      </div>

      <main className="container mx-auto max-w-6xl px-4 lg:px-8 py-8 flex-1 space-y-6 animate-fadeIn">
        {/* Filter Controls */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search plumbing, AC maintenance, electrical..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs font-medium text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {categories.map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-[#14213D] text-white'
                    : 'bg-[#F8FAFC] text-[#64748B] border border-slate-200 hover:text-[#0F172A]'
                }`}
              >
                {cat === 'ALL' ? 'All Specialties' : cat}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <EmptyState title="Catalogue Unavailable" description={error} />
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <CardSkeleton count={6} />
          </div>
        ) : filteredCatalogue.length === 0 ? (
          <EmptyState
            title="No matching services"
            description="Clear your filters or search query to inspect all available Quick-Fix services."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearchQuery('');
              setSelectedCategory('ALL');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCatalogue.map((item) => {
              const vis = getServiceVisual(item.serviceName, item.categoryName);
              const Icon = vis.icon;
              return (
                <div
                  key={item.serviceUniqueId}
                  className="bg-white border border-slate-200/90 rounded-2xl p-6 flex flex-col justify-between gap-4 qf-card-hover"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${vis.iconBg}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      {getStatusBadge(item.applicationStatus)}
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        {item.categoryName || vis.label}
                      </span>
                      <h2 className="text-base font-extrabold text-[#0F172A] mt-0.5">{item.serviceName}</h2>
                      <p className="text-xs text-[#64748B] line-clamp-2 mt-1 leading-relaxed">
                        {item.description || vis.guidance}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#64748B] flex items-center gap-1 font-medium">
                        <IndianRupee className="w-3.5 h-3.5 text-[#16A34A]" /> Est. Payout
                      </span>
                      <span className="font-extrabold text-[#0F172A] tabular-nums">
                        ₹{item.estimatedEarningMin || 250} – ₹{item.estimatedEarningMax || 900}
                      </span>
                    </div>

                    <Link
                      to={`/provider/services/${item.serviceUniqueId}/guidance`}
                      className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      Inspect Guide & Apply <ChevronRight className="w-4 h-4" />
                    </Link>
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
