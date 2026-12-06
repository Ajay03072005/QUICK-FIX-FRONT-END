import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Calendar, MapPin } from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import BookingStepper from '../../components/booking/BookingStepper';

export default function BookingConfirmationPage() {
  const location = useLocation();
  const booking = location.state?.booking;

  if (!booking) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Header />
        <main className="container mx-auto px-4 py-20 flex-1 max-w-xl text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Booking not found</h1>
          <p className="text-sm text-[#64748B]">
            Open this page from a submitted booking or view your saved appointments.
          </p>
          <Link
            to="/customer/bookings"
            className="inline-flex px-5 py-3 rounded-xl bg-[#2563EB] text-white font-bold text-sm hover:bg-[#1D4ED8] transition"
          >
            View My Bookings
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 max-w-3xl space-y-6 animate-fadeIn">
        <BookingStepper currentStep={5} />

        <div className="text-center space-y-4">
          <div className="w-20 h-20 rounded-2xl bg-emerald-50 text-[#16A34A] border border-emerald-200 flex items-center justify-center mx-auto shadow-md">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-[#16A34A] uppercase tracking-widest">
              Dispatch Submitted
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
              Booking Request Confirmed
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto">
              Your request has been sent to the selected specialist. Track live confirmation and arrival status below.
            </p>
          </div>
        </div>

        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200/90 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <span className="block text-[10px] font-bold text-[#64748B] uppercase tracking-wider">
                Booking Reference
              </span>
              <span className="text-lg font-extrabold font-mono text-[#2563EB]">
                {booking.uniqueId || booking.bookingUniqueId}
              </span>
            </div>
            <StatusBadge status={booking.status || 'WAITING_FOR_PROVIDER'} />
          </div>

          <div className="space-y-3 text-xs sm:text-sm text-[#0F172A]">
            <div className="flex justify-between items-center py-1">
              <span className="text-[#64748B] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#2563EB]" /> Scheduled Window
              </span>
              <span className="font-bold">
                {booking.bookingDate} at {booking.bookingTime}
              </span>
            </div>

            {booking.customerAddress && (
              <div className="flex justify-between items-center py-1 gap-4">
                <span className="text-[#64748B] flex items-center gap-1.5 shrink-0">
                  <MapPin className="w-4 h-4 text-[#F59E0B]" /> Location
                </span>
                <span className="font-semibold text-right truncate">{booking.customerAddress}</span>
              </div>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-slate-100">
              <span className="text-[#64748B] font-bold uppercase text-xs">Estimated Fare</span>
              <span className="text-xl font-extrabold text-[#14213D] tabular-nums">
                ₹{booking.totalAmount || booking.totalPrice || 400}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to={`/customer/bookings/${booking.uniqueId || booking.bookingUniqueId}/track`}
            className="px-6 py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm rounded-xl shadow-md shadow-[#2563EB]/20 transition flex items-center gap-2"
          >
            Open Live Tracking <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/customer/bookings"
            className="px-6 py-3.5 bg-white hover:bg-[#F8FAFC] text-[#0F172A] border border-slate-200 font-bold text-sm rounded-xl transition"
          >
            View All Bookings
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
