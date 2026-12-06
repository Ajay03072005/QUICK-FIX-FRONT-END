import React from 'react';
import { ShieldCheck, MapPin, User, Tag, Receipt } from 'lucide-react';

export default function PaymentSummary({ booking }) {
  if (!booking) return null;

  const servicePrice = booking.servicePrice || booking.serviceCharge || 0;
  const distanceCharge = booking.distanceCharge || 0;
  const totalAmount = booking.totalAmount || booking.totalPrice || (Number(servicePrice) + Number(distanceCharge));
  const distanceKm = booking.distanceKm || booking.distance || 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#14213D]/8 text-[#14213D] rounded-xl flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-[#0F172A] text-base">Fare Summary</h3>
            <p className="text-xs text-[#64748B]">Server-calculated booking invoice</p>
          </div>
        </div>
        <span className="text-xs font-mono font-bold text-[#14213D] bg-[#F8FAFC] border border-slate-200 px-3 py-1 rounded-xl">
          #{booking.bookingUniqueId || booking.uniqueId}
        </span>
      </div>

      <div className="space-y-3 bg-[#F8FAFC] p-4 rounded-xl border border-slate-200/70">
        <div className="flex justify-between items-center text-xs">
          <span className="text-[#64748B] font-medium flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-[#2563EB]" /> Service
          </span>
          <span className="font-bold text-[#0F172A]">{booking.serviceName || 'Home Service'}</span>
        </div>

        {booking.providerName && (
          <div className="flex justify-between items-center text-xs">
            <span className="text-[#64748B] font-medium flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#2563EB]" /> Technician
            </span>
            <span className="font-bold text-[#0F172A]">{booking.providerName}</span>
          </div>
        )}

        {booking.customerAddress && (
          <div className="flex justify-between items-center text-xs gap-4">
            <span className="text-[#64748B] font-medium flex items-center gap-1.5 shrink-0">
              <MapPin className="w-3.5 h-3.5 text-[#F59E0B]" /> Location ({distanceKm} km)
            </span>
            <span className="font-semibold text-[#0F172A] truncate text-right">
              {booking.customerAddress}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-2.5 text-sm">
        <div className="flex justify-between text-[#64748B]">
          <span>Service Base Charge</span>
          <span className="font-semibold text-[#0F172A] tabular-nums">₹{(Number(servicePrice) || 0).toFixed(2)}</span>
        </div>

        <div className="flex justify-between text-[#64748B]">
          <span>Distance Travel Fee ({distanceKm || 0} km)</span>
          <span className="font-semibold text-[#0F172A] tabular-nums">₹{(Number(distanceCharge) || 0).toFixed(2)}</span>
        </div>

        <div className="pt-3 border-t border-dashed border-slate-200 flex justify-between items-baseline">
          <div>
            <span className="font-extrabold text-[#0F172A] text-base">Total Payable</span>
            <p className="text-[11px] text-[#64748B]">Inclusive of platform rates</p>
          </div>
          <span className="text-2xl font-extrabold text-[#14213D] tabular-nums">
            ₹{(Number(totalAmount) || 0).toFixed(2)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 p-3 bg-emerald-50/80 rounded-xl border border-emerald-200 text-[#16A34A] text-xs font-medium">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        <span>Pay online securely or settle directly with your verified provider.</span>
      </div>
    </div>
  );
}
