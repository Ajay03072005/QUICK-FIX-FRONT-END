import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, CheckCircle2, FileText } from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import PaymentSummary from '../../components/payment/PaymentSummary';
import PaymentStatusBadge from '../../components/payment/PaymentStatusBadge';
import RazorpayCheckoutButton from '../../components/payment/RazorpayCheckoutButton';
import ReceiptModal from '../../components/payment/ReceiptModal';
import { bookingApi } from '../../api/bookingApi';
import { paymentApi } from '../../api/paymentApi';
import { useNotification } from '../../context/NotificationContext';

export default function BookingPaymentPage() {
  const { uniqueId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showReceipt, setShowReceipt] = useState(false);
  const { showToast } = useNotification();

  useEffect(() => {
    const fetchBookingAndPayment = async () => {
      try {
        const bookingData = await bookingApi.getBookingById(uniqueId);
        setBooking(bookingData);

        try {
          const paymentData = await paymentApi.getBookingPayment(uniqueId);
          setPayment(paymentData);
        } catch {
          // Payment record not created yet
        }
      } catch {
        showToast('Unable to fetch booking payment details.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchBookingAndPayment();
  }, [uniqueId]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Header />
        <div className="container mx-auto px-4 py-24 text-center text-sm font-semibold text-[#64748B] flex-1">
          Loading checkout details...
        </div>
        <Footer />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center flex-1 space-y-3">
          <h1 className="text-xl font-extrabold text-[#0F172A]">Booking not found</h1>
          <Link to="/customer/bookings" className="inline-block text-xs text-[#2563EB] font-bold hover:underline">
            Back to My Bookings
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const isAlreadyPaid =
    (payment && (payment.status === 'SUCCESS' || payment.status === 'PAID')) ||
    booking.paymentStatus === 'PAID';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 max-w-4xl space-y-6 animate-fadeIn">
        <div className="flex items-center justify-between">
          <Link
            to={`/customer/bookings/${uniqueId}/track`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748B] hover:text-[#2563EB] transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Tracking
          </Link>
          <PaymentStatusBadge status={isAlreadyPaid ? 'SUCCESS' : 'DIRECT'} />
        </div>

        {/* Page Banner */}
        <div className="bg-[#14213D] text-white p-6 sm:p-8 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <span className="text-[11px] font-bold text-[#F59E0B] uppercase tracking-wider">
              Service Checkout
            </span>
            <h1 className="text-2xl font-extrabold text-white mt-1">Payment & Settlement</h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Booking Ref: {booking.bookingUniqueId || uniqueId}
            </p>
          </div>
          <div className="bg-white/10 p-4 rounded-xl border border-white/15 text-right">
            <span className="text-[11px] text-slate-300 block font-medium">Amount Payable</span>
            <span className="text-2xl font-extrabold text-[#F59E0B] tabular-nums">
              ₹{(booking.totalAmount || booking.totalPrice || 0).toFixed(2)}
            </span>
          </div>
        </div>

        {isAlreadyPaid ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 bg-white text-[#16A34A] border border-emerald-200 rounded-2xl flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#0F172A]">Payment Already Confirmed</h2>
              <p className="text-xs text-[#16A34A] mt-1 font-medium">
                Verified server-side invoice available for download.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowReceipt(true)}
                className="px-5 py-2.5 bg-[#16A34A] hover:bg-[#15803D] text-white rounded-xl text-xs font-bold transition inline-flex items-center gap-2"
              >
                <FileText className="w-4 h-4" /> View Receipt
              </button>
              <Link
                to="/customer/bookings"
                className="px-5 py-2.5 bg-white border border-slate-200 text-[#0F172A] hover:bg-[#F8FAFC] rounded-xl text-xs font-bold transition"
              >
                My Bookings
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-7">
              <PaymentSummary booking={booking} />
            </div>

            <div className="md:col-span-5 space-y-4">
              <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
                <h3 className="font-extrabold text-[#0F172A] text-base flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#2563EB]" /> Payment Options
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Pay securely online via Razorpay or settle directly with your service provider after completion.
                </p>

                <RazorpayCheckoutButton
                  booking={booking}
                  onPaymentSuccess={(verification) => {
                    if (verification?.paymentUniqueId) {
                      navigate(`/customer/payment/result/${verification.paymentUniqueId}`);
                    } else {
                      setShowReceipt(true);
                    }
                  }}
                />

                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3.5 text-xs text-[#64748B]">
                  Paying via Cash or direct UPI? Confirm the server-calculated total above directly with your provider.
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {showReceipt && (
        <ReceiptModal
          bookingUniqueId={uniqueId}
          paymentUniqueId={payment?.uniqueId}
          onClose={() => setShowReceipt(false)}
        />
      )}

      <Footer />
    </div>
  );
}
