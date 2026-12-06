import React, { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Wrench,
  CheckCircle2,
  Clock,
  AlertCircle,
  BookOpen,
  ArrowRight,
  Compass,
} from 'lucide-react';
import ProviderPortalNav from '../../components/provider/ProviderPortalNav';
import Footer from '../../components/common/Footer';
import EmptyState from '../../components/common/EmptyState';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { providerApi } from '../../api/providerApi';
import { serviceApi } from '../../api/serviceApi';
import { useAuth } from '../../context/AuthContext';
import { getServiceVisual } from '../../utils/serviceVisuals';

export default function ProviderServicesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeServices, setActiveServices] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeTab, setActiveTab] = useState('ACTIVE');

  useEffect(() => {
    if (!user?.providerUniqueId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError('');

    Promise.all([
      providerApi.getProviderById(user.providerUniqueId),
      serviceApi.getAllServices(),
      providerApi.getMyApplications(user.providerUniqueId).catch(() => []),
    ])
      .then(([provider, allServices, myApps]) => {
        const activeHistories = (provider.providerServices || []).filter(
          (item) => String(item.status || '').toUpperCase() === 'ACTIVE'
        );
        const activeServiceNames = new Set(activeHistories.map((item) => item.service));
        const activeMatched = (allServices || []).filter(
          (s) =>
            activeServiceNames.has(s.categoryId) ||
            activeServiceNames.has(s.name) ||
            activeServiceNames.has(s.uniqueId)
        );
        setActiveServices(activeMatched);
        setApplications(Array.isArray(myApps) ? myApps : []);
      })
      .catch(() => setLoadError('Could not load your services. Please refresh and try again.'))
      .finally(() => setLoading(false));
  }, [user?.providerUniqueId]);

  const pendingApps = useMemo(
    () => applications.filter((a) => String(a.status).toUpperCase() === 'PENDING'),
    [applications]
  );

  const rejectedApps = useMemo(
    () => applications.filter((a) => String(a.status).toUpperCase() === 'REJECTED'),
    [applications]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <ProviderPortalNav />

      <div className="bg-[#14213D] text-white py-9 px-4 lg:px-8 border-b border-white/10">
        <div className="container mx-auto max-w-5xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-[#F59E0B] uppercase tracking-wider block">
              Partner Catalogue
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold">My Offered Services</h1>
            <p className="text-slate-300 text-xs sm:text-sm max-w-xl">
              Manage active authorizations, pending onboarding applications, and required trade checklists.
            </p>
          </div>

          <Link
            to="/provider/services/discover"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs shadow-md transition shrink-0"
          >
            <Compass className="w-4 h-4" /> Explore & Apply for Services
          </Link>
        </div>
      </div>

      <main className="container mx-auto max-w-5xl px-4 lg:px-8 py-8 flex-1 space-y-6 animate-fadeIn">
        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
          {[
            { id: 'ACTIVE', label: `Active Approved (${activeServices.length})` },
            { id: 'PENDING', label: `Pending Review (${pendingApps.length})` },
            { id: 'REJECTED', label: `Needs Attention (${rejectedApps.length})` },
          ].map((tab) => (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                activeTab === tab.id
                  ? 'bg-[#14213D] text-white'
                  : 'bg-white text-[#64748B] hover:text-[#0F172A] border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loadError ? (
          <EmptyState title="Failed to load services" description={loadError} />
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <CardSkeleton count={4} />
          </div>
        ) : activeTab === 'ACTIVE' ? (
          activeServices.length === 0 ? (
            <EmptyState
              icon={Wrench}
              title="No approved services yet"
              description="Explore the service discovery guide to submit an application for the categories you specialize in."
              actionLabel="Discover Services"
              onAction={() => navigate('/provider/services/discover')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {activeServices.map((srv) => {
                const vis = getServiceVisual(srv.name, srv.categoryName);
                const Icon = vis.icon;
                return (
                  <div
                    key={srv.uniqueId}
                    className="bg-white border border-slate-200/90 rounded-2xl p-6 flex flex-col justify-between gap-4 qf-card-hover"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${vis.iconBg}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="text-base font-extrabold text-[#0F172A]">{srv.name}</h2>
                          <p className="text-xs text-[#64748B]">{srv.categoryName || vis.label}</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-[#16A34A] border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> Active
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                      <span className="text-[#64748B]">
                        Base rate: <strong className="text-[#0F172A]">₹{srv.startingPrice || 249}</strong>
                      </span>
                      <Link
                        to={`/provider/services/${srv.uniqueId}/guidance`}
                        className="inline-flex items-center gap-1 text-[#2563EB] font-bold hover:underline"
                      >
                        <BookOpen className="w-3.5 h-3.5" /> Guidance <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : activeTab === 'PENDING' ? (
          pendingApps.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No pending applications"
              description="All submitted applications have been reviewed by the Quick-Fix Admin team."
            />
          ) : (
            <div className="space-y-4">
              {pendingApps.map((app) => (
                <div
                  key={app.uniqueId || app.id}
                  className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#0F172A]">{app.serviceName}</h3>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        Under Review
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1">
                      Experience: {app.experienceYears} yrs • Area: {app.serviceArea || 'Standard'}
                    </p>
                  </div>
                  <Link
                    to={`/provider/services/${app.serviceUniqueId}/guidance`}
                    className="text-xs font-bold text-[#2563EB] hover:underline"
                  >
                    View Guide →
                  </Link>
                </div>
              ))}
            </div>
          )
        ) : rejectedApps.length === 0 ? (
          <EmptyState
            icon={AlertCircle}
            title="No declined applications"
            description="None of your service applications require revision."
          />
        ) : (
          <div className="space-y-4">
            {rejectedApps.map((app) => (
              <div
                key={app.uniqueId || app.id}
                className="bg-white border border-red-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">{app.serviceName}</h3>
                  <p className="text-xs text-[#DC2626] mt-1 font-medium">
                    Feedback: {app.rejectionReason || 'Verification details incomplete'}
                  </p>
                </div>
                <Link
                  to={`/provider/services/${app.serviceUniqueId}/guidance`}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold shrink-0"
                >
                  Review & Re-apply
                </Link>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
