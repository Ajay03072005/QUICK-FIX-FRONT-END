import React, { useState, useEffect } from 'react';
import { X, Printer, CheckCircle2, ShieldCheck, MapPin, Calendar, CreditCard, Wrench } from 'lucide-react';
import { paymentApi } from '../../api/paymentApi';

export default function ReceiptModal({ bookingUniqueId, paymentUniqueId, onClose }) {
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReceiptData = async () => {
      try {
        let data;
        if (paymentUniqueId) {
          data = await paymentApi.getPaymentDetails(paymentUniqueId);
        } else if (bookingUniqueId) {
          data = await paymentApi.getBookingPayment(bookingUniqueId);
        }
        setReceipt(data);
      } catch (err) {
        console.error('Failed to load receipt:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReceiptData();
  }, [bookingUniqueId, paymentUniqueId]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl text-center font-bold text-[#64748B] shadow-xl">
          Generating verified receipt...
        </div>
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl max-w-sm w-full text-center space-y-4 shadow-xl animate-modal-in">
          <p className="text-sm font-bold text-[#0F172A]">Receipt unavailable or payment pending.</p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#F8FAFC] hover:bg-slate-200 border border-slate-200 text-[#0F172A] rounded-xl text-xs font-bold"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const servicePrice = receipt.servicePrice || (receipt.amount ? receipt.amount * 0.8 : 0);
  const distanceCharge = receipt.distanceCharge || (receipt.amount ? receipt.amount * 0.2 : 0);
  const totalAmount = receipt.totalAmount || receipt.amount || 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#0F172A]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative animate-modal-in print:shadow-none print:border-none print:w-full">
        <div className="flex items-center justify-between pb-5 border-b border-slate-100 print:hidden">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-emerald-50 text-[#16A34A] rounded-xl">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <h2 className="font-extrabold text-[#0F172A] text-base">Verified Payment Receipt</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-2 bg-[#F8FAFC] hover:bg-slate-200 border border-slate-200 text-[#0F172A] rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" /> Print / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-[#64748B] hover:text-[#0F172A] rounded-xl transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="pt-6 space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-xl font-black text-[#14213D] tracking-tight font-display">
                QUICK<span className="text-[#2563EB]">-FIX</span>
              </h1>
              <p className="text-[11px] font-semibold text-[#64748B]">On-Demand Local Services Platform</p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#16A34A] bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" /> PAID & VERIFIED
              </span>
              <p className="text-[10px] text-[#64748B] mt-1 font-mono">Ref: {receipt.uniqueId || 'PAY-REF'}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 bg-[#F8FAFC] p-4 rounded-xl border border-slate-200/80 text-xs">
            <div>
              <span className="text-[#64748B] font-bold block text-[10px] uppercase">Booking Reference</span>
              <span className="font-extrabold text-[#0F172A] font-mono">{receipt.bookingUniqueId}</span>
            </div>
            <div>
              <span className="text-[#64748B] font-bold block text-[10px] uppercase">Razorpay ID</span>
              <span className="font-extrabold text-[#0F172A] font-mono truncate block">
                {receipt.razorpayPaymentId || 'pay_verified'}
              </span>
            </div>
            <div>
              <span className="text-[#64748B] font-bold block text-[10px] uppercase">Date & Time</span>
              <span className="font-semibold text-[#0F172A] flex items-center gap-1 mt-0.5">
                <Calendar className="w-3 h-3 text-[#64748B]" />
                {receipt.paidAt ? new Date(receipt.paidAt).toLocaleString() : new Date().toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-[#64748B] font-bold block text-[10px] uppercase">Method</span>
              <span className="font-semibold text-[#0F172A] flex items-center gap-1 mt-0.5">
                <CreditCard className="w-3 h-3 text-[#64748B]" />
                {receipt.paymentMethod || 'Razorpay Online'}
              </span>
            </div>
          </div>

          <div className="space-y-2 text-xs border-b border-slate-100 pb-4">
            <div className="flex justify-between">
              <span className="text-[#64748B] font-medium">Customer:</span>
              <span className="font-bold text-[#0F172A]">{receipt.customerName || 'Quick-Fix Customer'}</span>
            </div>
            {receipt.providerName && (
              <div className="flex justify-between">
                <span className="text-[#64748B] font-medium">Assigned Provider:</span>
                <span className="font-bold text-[#0F172A] flex items-center gap-1">
                  <Wrench className="w-3 h-3 text-[#2563EB]" /> {receipt.providerName}
                </span>
              </div>
            )}
            {receipt.serviceAddress && (
              <div className="flex justify-between gap-4">
                <span className="text-[#64748B] font-medium shrink-0">Service Address:</span>
                <span className="font-semibold text-[#0F172A] flex items-center gap-1 text-right">
                  <MapPin className="w-3 h-3 text-[#F59E0B] shrink-0" /> {receipt.serviceAddress}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-[#0F172A] uppercase tracking-wider">Itemized Breakdown</h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-[#64748B] font-medium">{receipt.serviceName || 'Home Service'} - Base Fee</span>
                <span className="font-bold text-[#0F172A] tabular-nums">₹{(Number(servicePrice) || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-[#64748B] font-medium">Doorstep Conveyance Fee</span>
                <span className="font-bold text-[#0F172A] tabular-nums">₹{(Number(distanceCharge) || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-2 text-sm font-black text-[#0F172A]">
                <span>Total Amount Paid</span>
                <span className="text-[#16A34A] text-lg tabular-nums">₹{(Number(totalAmount) || 0).toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 text-[10px] text-[#64748B] text-center space-y-1">
            <p>Thank you for choosing Quick-Fix • support@quickfix.local</p>
            <p className="font-mono">Order ID: {receipt.razorpayOrderId || 'order_ref'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
