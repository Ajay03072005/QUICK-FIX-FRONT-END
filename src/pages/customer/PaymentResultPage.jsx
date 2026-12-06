import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, XCircle, FileText, ArrowRight, Home, RefreshCw } from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import ReceiptModal from '../../components/payment/ReceiptModal';
import { paymentApi } from '../../api/paymentApi';

export default function PaymentResultPage() {
  const { paymentRef } = useParams();
  const [paymentDetails, setPaymentDetails] = useState(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPayment = async () => {
      try {
        const data = await paymentApi.getPaymentDetails(paymentRef);
        setPaymentDetails(data);
      } catch {
        setPaymentDetails(null);
      } finally {
        setLoading(false);
      }
    };
    fetchPayment();
  }, [paymentRef]);

  const isSuccess = Boolean(
    paymentDetails && (paymentDetails.status === 'SUCCESS' || paymentDetails.status === 'PAID')
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 py-12 flex-1 max-w-xl flex items-center justify-center animate-fadeIn">
        <div className="bg-white rounded-2xl p-8 sm:p-10 shadow-lg border border-slate-200/90 w-full text-center space-y-6">
          {loading ? (
            <p className="text-sm font-semibold text-[#64748B] py-10">Verifying transaction...</p>
          ) : isSuccess ? (
            <>
              <div className="w-16 h-16 bg-emerald-50 text-[#16A34A] border border-emerald-200 rounded-2xl flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <span className="text-[11px] font-bold text-[#16A34A] bg-emerald-50 px-3 py-1 rounded-full uppercase tracking-wider border border-emerald-200">
                  Verified Server-Side
                </span>
                <h1 className="text-2xl font-extrabold text-[#0F172A] mt-3">Payment Successful</h1>
                <p className="text-xs text-[#64748B] mt-1">
                  Quick-Fix has recorded and verified your payment receipt.
                </p>
              </div>

              <div className="bg-[#F8FAFC] p-4 rounded-xl border border-slate-200/80 text-xs space-y-2 text-left">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Transaction Ref:</span>
                  <span className="font-mono font-bold text-[#0F172A]">{paymentRef}</span>
                </div>
                {paymentDetails?.razorpayPaymentId && (
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Razorpay ID:</span>
                    <span className="font-mono font-bold text-[#0F172A]">
                      {paymentDetails.razorpayPaymentId}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-sm">
                  <span className="text-[#0F172A]">Amount Paid:</span>
                  <span className="text-[#16A34A] tabular-nums">
                    ₹{(paymentDetails?.amount || paymentDetails?.totalAmount || 0).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowReceipt(true)}
                  className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold py-3.5 px-4 rounded-xl shadow-sm transition flex items-center justify-center gap-2 text-sm"
                >
                  <FileText className="w-4 h-4" /> View Verified Receipt
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/customer/bookings"
                    className="py-3 px-4 bg-[#F8FAFC] hover:bg-slate-200 border border-slate-200 text-[#0F172A] font-bold rounded-xl transition text-xs flex items-center justify-center gap-1.5"
                  >
                    <Home className="w-4 h-4" /> My Bookings
                  </Link>
                  <Link
                    to="/customer/dashboard"
                    className="py-3 px-4 bg-[#F8FAFC] hover:bg-slate-200 border border-slate-200 text-[#0F172A] font-bold rounded-xl transition text-xs flex items-center justify-center gap-1.5"
                  >
                    Dashboard <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="w-16 h-16 bg-red-50 text-[#DC2626] border border-red-200 rounded-2xl flex items-center justify-center mx-auto">
                <XCircle className="w-9 h-9" />
              </div>

              <div>
                <span className="text-[11px] font-bold text-[#DC2626] bg-red-50 px-3 py-1 rounded-full uppercase tracking-wider border border-red-200">
                  Verification Issue
                </span>
                <h1 className="text-2xl font-extrabold text-[#0F172A] mt-3">
                  Payment Could Not Be Verified
                </h1>
                <p className="text-xs text-[#64748B] mt-1">
                  The transaction signature could not be confirmed or the window was closed early.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <Link
                  to={`/customer/payment/${paymentDetails?.bookingUniqueId || paymentRef}`}
                  className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold py-3 px-4 rounded-xl transition text-xs flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" /> Retry Payment
                </Link>
                <Link
                  to="/customer/bookings"
                  className="w-full bg-[#F8FAFC] hover:bg-slate-200 border border-slate-200 text-[#0F172A] font-bold py-2.5 px-4 rounded-xl transition text-xs"
                >
                  Back to My Bookings
                </Link>
              </div>
            </>
          )}
        </div>
      </main>

      {showReceipt && (
        <ReceiptModal paymentUniqueId={paymentRef} onClose={() => setShowReceipt(false)} />
      )}

      <Footer />
    </div>
  );
}
