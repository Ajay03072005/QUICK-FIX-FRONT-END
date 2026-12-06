import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  ShieldCheck,
  ArrowLeft,
  AlertCircle,
  Sparkles,
  Layers,
  Sliders,
  Clock,
  Tag,
  Award,
  ThumbsUp,
} from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import StarRating from '../../components/common/StarRating';
import { serviceApi } from '../../api/serviceApi';
import { useBooking } from '../../context/BookingContext';
import { getServiceVisual, getPricingModelMeta } from '../../utils/serviceVisuals';

export default function ServiceDetailsPage() {
  const { uniqueId } = useParams();
  const [service, setService] = useState(null);
  const [pricingConfig, setPricingConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedOptions, setSelectedOptions] = useState({});
  const [quantities, setQuantities] = useState({});
  const [selectedPackageId, setSelectedPackageId] = useState(null);
  const [customerNotes, setCustomerNotes] = useState('');

  const [pricePreview, setPricePreview] = useState(null);
  const [calculating, setCalculating] = useState(false);
  const [validationError, setValidationError] = useState('');

  const navigate = useNavigate();
  const { updateDraft } = useBooking();

  const fetchPricePreview = async (sId, opts, qtys, pkgId, notes) => {
    setCalculating(true);
    setValidationError('');

    const payload = {
      serviceUniqueId: sId,
      packageId: pkgId,
      selectedOptions: Object.entries(opts).map(([gId, oIds]) => ({
        groupId: Number(gId),
        optionIds: oIds,
      })),
      quantities: Object.entries(qtys).map(([gId, val]) => ({
        groupId: Number(gId),
        value: Number(val),
      })),
      customerNotes: notes,
    };

    try {
      const calc = await serviceApi.calculatePrice(payload);
      setPricePreview(calc);
    } catch (err) {
      const msg = err.response?.data?.message || 'Please complete required options to calculate total.';
      setValidationError(msg);
    } finally {
      setCalculating(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    Promise.all([
      serviceApi.getServiceById(uniqueId),
      serviceApi.getPricingConfig(uniqueId).catch(() => null),
    ])
      .then(([srvData, configData]) => {
        if (!isMounted) return;
        setService(srvData);
        setPricingConfig(configData);

        if (configData) {
          const initialOpts = {};
          const initialQty = {};

          if (Array.isArray(configData.optionGroups)) {
            configData.optionGroups.forEach((grp) => {
              if (grp.inputType === 'AREA' || grp.inputType === 'NUMBER') {
                initialQty[grp.id] = Number(grp.minValue || 1);
              } else if (
                Array.isArray(grp.options) &&
                grp.options.length > 0 &&
                grp.isRequired &&
                grp.selectionType === 'SINGLE'
              ) {
                initialOpts[grp.id] = [grp.options[0].id];
              }
            });
          }

          let defaultPkgId = null;
          if (Array.isArray(configData.packages) && configData.packages.length > 0) {
            defaultPkgId = configData.packages[0].id;
            setSelectedPackageId(defaultPkgId);
          }

          setSelectedOptions(initialOpts);
          setQuantities(initialQty);

          fetchPricePreview(srvData.uniqueId, initialOpts, initialQty, defaultPkgId, '');
        }
        setLoading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setError('Unable to load service details.');
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [uniqueId]);

  const handleOptionToggle = (groupId, optionId, isSingle) => {
    const next = { ...selectedOptions };
    if (isSingle) {
      next[groupId] = [optionId];
    } else {
      const current = next[groupId] || [];
      next[groupId] = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
    }
    setSelectedOptions(next);
    fetchPricePreview(service.uniqueId, next, quantities, selectedPackageId, customerNotes);
  };

  const handleQuantityChange = (groupId, value) => {
    const next = { ...quantities, [groupId]: Number(value) };
    setQuantities(next);
    fetchPricePreview(service.uniqueId, selectedOptions, next, selectedPackageId, customerNotes);
  };

  const handlePackageSelect = (pkgId) => {
    setSelectedPackageId(pkgId);
    fetchPricePreview(service.uniqueId, selectedOptions, quantities, pkgId, customerNotes);
  };

  const handleNotesChange = (text) => {
    setCustomerNotes(text);
    fetchPricePreview(service.uniqueId, selectedOptions, quantities, selectedPackageId, text);
  };

  const handleBookService = () => {
    if (validationError) return;

    const calculatedCharge =
      pricePreview?.subtotal != null ? Number(pricePreview.subtotal) : Number(service.startingPrice || 0);

    const pricingSelectionPayload = {
      serviceUniqueId: service.uniqueId,
      packageId: selectedPackageId,
      selectedOptions: Object.entries(selectedOptions).map(([gId, oIds]) => ({
        groupId: Number(gId),
        optionIds: oIds,
      })),
      quantities: Object.entries(quantities).map(([gId, val]) => ({
        groupId: Number(gId),
        value: Number(val),
      })),
      customerNotes,
    };

    updateDraft({
      service,
      serviceCharge: calculatedCharge,
      pricingSelection: pricingSelectionPayload,
      pricingModel: service.pricingModel || 'FIXED',
      priceBreakdown: pricePreview?.breakdown || [],
      bookingUniqueId: undefined,
      provider: null,
      distanceKm: undefined,
      distanceCharge: undefined,
    });

    navigate('/customer/select-address');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Header />
        <div className="container mx-auto px-4 py-24 text-center space-y-3 flex-1 flex flex-col justify-center items-center">
          <div className="w-10 h-10 border-4 border-[#2563EB] border-t-transparent rounded-full animate-spin" />
          <p className="text-[#64748B] font-semibold text-sm">Loading service pricing & configuration...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Header />
        <main className="container mx-auto px-4 lg:px-8 py-16 flex-1 flex flex-col items-center justify-center text-center">
          <div className="max-w-md bg-white p-8 rounded-2xl border border-slate-200 shadow-md space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-[#0F172A]">Service Not Found</h1>
            <p className="text-xs text-[#64748B] leading-relaxed">
              The requested service is unavailable. Browse our active service catalogue to continue.
            </p>
            <Link
              to="/services"
              className="inline-block px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-xl transition"
            >
              Browse All Services
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const pricingModel = service.pricingModel || 'FIXED';
  const pricingMeta = getPricingModelMeta(pricingModel);
  const visual = getServiceVisual(service.name, service.categoryName);
  const VisualIcon = visual.icon;
  const isQuotation = pricingModel === 'QUOTATION' || pricePreview?.isQuotation;
  const groups = pricingConfig?.optionGroups || [];
  const packages = pricingConfig?.packages || [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6 animate-fadeIn">
        <div className="flex items-center justify-between">
          <Link
            to="/services"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#2563EB] transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Services
          </Link>
          <span className="text-xs text-[#64748B] hidden sm:inline">
            Step 1 of 5 • Configure Requirements
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
          {/* Left Configuration Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Hero Service Header Card */}
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${visual.iconBg}`}>
                    <VisualIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB] flex items-center gap-1">
                      <Tag className="w-3 h-3" /> {service.categoryName || visual.label}
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
                      {service.name}
                    </h1>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${pricingMeta.badge}`}>
                  {pricingMeta.label}
                </span>
              </div>

              <p className="text-sm text-[#64748B] leading-relaxed">
                {service.shortDescription || service.description || visual.guidance}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100 text-xs text-[#64748B]">
                <StarRating rating={service.rating || 4.8} reviewCount={service.reviewCount || 36} />
                <span className="inline-flex items-center gap-1 font-medium">
                  <Clock className="w-3.5 h-3.5 text-[#2563EB]" /> {service.estimatedDuration || visual.duration}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified Pros
                </span>
              </div>
            </div>

            {/* Packages Selection */}
            {packages.length > 0 && (
              <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
                <h2 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                  <Layers className="w-5 h-5 text-[#2563EB]" /> Select Service Package Tier
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {packages.map((pkg) => {
                    const isSelected = selectedPackageId === pkg.id;
                    return (
                      <button
                        type="button"
                        key={pkg.id}
                        onClick={() => handlePackageSelect(pkg.id)}
                        className={`p-5 rounded-2xl border text-left transition flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'border-[#2563EB] bg-blue-50/40 ring-2 ring-[#2563EB]/20'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-sm text-[#0F172A]">{pkg.packageName}</span>
                            <span className="text-base font-extrabold text-[#2563EB] tabular-nums">
                              ₹{pkg.price}
                            </span>
                          </div>
                          <p className="text-xs text-[#64748B] leading-relaxed">{pkg.description}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] font-bold">
                          <span className="text-[#64748B]">Tiered Service Scope</span>
                          <span className={isSelected ? 'text-[#2563EB]' : 'text-[#64748B]'}>
                            {isSelected ? '✓ Selected' : 'Choose'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Dynamic Option Groups */}
            {groups.length > 0 && (
              <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 shadow-xs space-y-5">
                <h2 className="text-base font-extrabold text-[#0F172A] flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-[#2563EB]" /> Customize Service Requirements
                </h2>

                <div className="space-y-4">
                  {groups.map((group) => {
                    const isSingle = group.selectionType === 'SINGLE';
                    const isAreaOrNumber = group.inputType === 'AREA' || group.inputType === 'NUMBER';
                    const isText = group.inputType === 'TEXT';

                    return (
                      <div key={group.id} className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-[#F8FAFC] space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
                            {group.groupName}
                            {group.isRequired && (
                              <span className="text-[#DC2626] text-[11px] font-bold">*Required</span>
                            )}
                          </label>
                          <span className="text-[10px] text-[#64748B] font-bold uppercase">
                            {group.selectionType} {group.inputType && `(${group.inputType})`}
                          </span>
                        </div>

                        {isAreaOrNumber && (
                          <div className="flex flex-wrap items-center gap-3">
                            <input
                              type="number"
                              min={Number(group.minValue || 1)}
                              max={Number(group.maxValue || 10000)}
                              value={quantities[group.id] || group.minValue || 1}
                              onChange={(e) => handleQuantityChange(group.id, e.target.value)}
                              className="w-32 p-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold text-[#0F172A] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                            />
                            <span className="text-xs font-semibold text-[#64748B]">
                              {group.unitLabel || 'units'}
                              {group.unitRate > 0 && ` (₹${group.unitRate} per ${group.unitLabel || 'unit'})`}
                            </span>
                          </div>
                        )}

                        {isText && (
                          <textarea
                            rows="3"
                            placeholder="Describe issue symptoms, model details, or scope of work..."
                            value={customerNotes}
                            onChange={(e) => handleNotesChange(e.target.value)}
                            className="w-full p-3 bg-white border border-slate-200 rounded-xl text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                          />
                        )}

                        {!isAreaOrNumber && !isText && Array.isArray(group.options) && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {group.options.map((opt) => {
                              const isChecked = (selectedOptions[group.id] || []).includes(opt.id);
                              return (
                                <button
                                  type="button"
                                  key={opt.id}
                                  onClick={() => handleOptionToggle(group.id, opt.id, isSingle)}
                                  className={`p-3.5 rounded-xl border text-left text-xs font-bold transition flex items-center justify-between ${
                                    isChecked
                                      ? 'border-[#2563EB] bg-white text-[#14213D] ring-2 ring-[#2563EB]/20'
                                      : 'border-slate-200 bg-white text-[#0F172A] hover:border-slate-300'
                                  }`}
                                >
                                  <span>{opt.optionName}</span>
                                  {Number(opt.additionalCharge) > 0 && (
                                    <span
                                      className={`text-[11px] font-extrabold px-2 py-0.5 rounded-lg tabular-nums ${
                                        isChecked
                                          ? 'bg-blue-50 text-[#2563EB]'
                                          : 'bg-[#F8FAFC] text-[#64748B]'
                                      }`}
                                    >
                                      +₹{opt.additionalCharge}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Service Guidance + Inclusions/Exclusions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 space-y-3">
                <h3 className="font-extrabold text-[#0F172A] text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A]" /> What's Included
                </h3>
                <ul className="space-y-2 text-xs text-[#64748B]">
                  {(service.included?.length ? service.included : [
                    'Complete diagnostic inspection by verified pro',
                    'Standard tools and protective site setup',
                    'Post-work operational quality check',
                  ]).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] mt-1.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 space-y-3">
                <h3 className="font-extrabold text-[#0F172A] text-sm flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-[#DC2626]" /> What's Excluded
                </h3>
                <ul className="space-y-2 text-xs text-[#64748B]">
                  {(service.excluded?.length ? service.excluded : [
                    'Major replacement hardware / spare parts cost',
                    'Structural masonry or concealed wiring repair',
                  ]).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626] mt-1.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Right Sticky Pricing Card */}
          <div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-lg shadow-[#14213D]/6 space-y-5 sticky top-24">
              <div>
                <span className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider block">
                  Estimated Service Fare
                </span>

                {isQuotation ? (
                  <div className="mt-2 space-y-1">
                    <span className="text-xl font-extrabold text-amber-700 block">Custom Quotation</span>
                    <p className="text-xs text-[#64748B] leading-relaxed">
                      Final price is confirmed after specialist inspection of your scope.
                    </p>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-extrabold text-[#14213D] tabular-nums">
                      ₹{pricePreview?.subtotal != null ? pricePreview.subtotal : service.startingPrice}
                    </span>
                    {calculating && (
                      <span className="text-xs text-[#2563EB] animate-pulse font-semibold">Updating...</span>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-[#64748B] mt-1">
                  Travel fee calculated accurately when choosing your address & nearby pro.
                </p>
              </div>

              {validationError && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>{validationError}</span>
                </div>
              )}

              {pricePreview?.breakdown && pricePreview.breakdown.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
                  <span className="font-bold text-[#0F172A] block">Itemized Price Details</span>
                  <div className="space-y-1.5 bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/70 max-h-48 overflow-y-auto">
                    {pricePreview.breakdown.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-[#64748B]">
                        <span className="truncate pr-2">{item.label}</span>
                        <span className="font-bold text-[#0F172A] shrink-0 tabular-nums">
                          {Number(item.amount) > 0 ? `₹${item.amount}` : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleBookService}
                disabled={Boolean(validationError) || calculating}
                className="w-full py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md shadow-[#2563EB]/20 transition active:scale-[0.98] flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                {isQuotation ? 'Request Quotation' : 'Select Address & Continue'}
              </button>

              <div className="pt-4 border-t border-slate-100 text-[11px] text-[#64748B] space-y-2">
                <div className="flex items-center gap-2">
                  <Award className="w-3.5 h-3.5 text-[#16A34A] shrink-0" /> Authoritative backend pricing lock
                </div>
                <div className="flex items-center gap-2">
                  <ThumbsUp className="w-3.5 h-3.5 text-[#2563EB] shrink-0" /> Choose your preferred nearby technician
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
