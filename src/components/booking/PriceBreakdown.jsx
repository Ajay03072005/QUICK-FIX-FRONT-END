import React from 'react';
import { Tag, MapPin, ShieldCheck } from 'lucide-react';

export default function PriceBreakdown({
  serviceCharge,
  distanceKm,
  distanceCharge,
  totalPrice,
}) {
  const formatAmount = (value) =>
    Number.isFinite(Number(value)) ? Number(value).toLocaleString('en-IN') : '—';

  return (
    <div className="bg-[#F8FAFC] p-5 rounded-2xl border border-slate-200/90 space-y-3.5">
      <div className="flex items-center justify-between">
        <h4 className="text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
          Fare Estimate Breakdown
        </h4>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-[#16A34A] text-[10px] font-bold rounded-full border border-emerald-200">
          <ShieldCheck className="w-3 h-3" /> Transparent
        </span>
      </div>

      <div className="space-y-2.5 text-xs sm:text-sm text-[#64748B]">
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-1.5 font-medium">
            <Tag className="w-3.5 h-3.5 text-[#2563EB]" /> Service Charge
          </span>
          <span className="font-bold text-[#0F172A] tabular-nums">₹{formatAmount(serviceCharge)}</span>
        </div>

        <div className="flex justify-between items-center">
          <span className="flex items-center gap-1.5 font-medium">
            <MapPin className="w-3.5 h-3.5 text-[#F59E0B]" /> Travel Fee ({distanceKm || 0} km)
          </span>
          <span className="font-bold text-[#0F172A] tabular-nums">₹{formatAmount(distanceCharge)}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-dashed border-slate-300 flex justify-between items-baseline">
        <div>
          <span className="block text-[11px] font-bold text-[#64748B] uppercase">Estimated Total</span>
          <span className="text-[11px] text-[#64748B]">Pay via Razorpay or directly after service</span>
        </div>
        <span className="text-2xl font-extrabold text-[#14213D] tabular-nums">
          ₹{formatAmount(totalPrice)}
        </span>
      </div>
    </div>
  );
}
