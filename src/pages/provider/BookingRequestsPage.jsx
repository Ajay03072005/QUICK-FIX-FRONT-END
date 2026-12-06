import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, XCircle, MapPin, Calendar } from 'lucide-react';
import ProviderPortalNav from '../../components/provider/ProviderPortalNav';
import Footer from '../../components/common/Footer';
import EmptyState from '../../components/common/EmptyState';
import { Modal } from '../../components/ui/UiPrimitives';
import { bookingApi } from '../../api/bookingApi';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';

export default function BookingRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const { showToast } = useNotification();
  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchRequests = () => {
    if (!user?.providerUniqueId) {
      setLoading(false);
      return;
    }
    bookingApi
      .getProviderBookings(user.providerUniqueId)
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setRequests(
          list.filter((b) =>
            ['WAITING_FOR_PROVIDER', 'WAITING_ACCEPTANCE', 'PENDING'].includes(
              String(b.status || '').toUpperCase()
            )
          )
        );
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRequests();
  }, [user]);

  const handleAccept = async (id) => {
    try {
      await bookingApi.acceptBookingRequest(id);
      showToast('Booking Accepted! Redirecting to active visit...', 'success');
      navigate(`/provider/active-service/${id}`);
    } catch {
      showToast('Unable to accept this booking right now.', 'error');
    }
  };

  const handleReject = async () => {
    if (!rejectingId) return;
    try {
      await bookingApi.rejectBookingRequest(rejectingId, rejectReason);
      showToast('Booking Request Declined', 'info');
      setRejectingId(null);
      setRejectReason('');
      fetchRequests();
    } catch {
      showToast('Failed to decline request.', 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <ProviderPortalNav />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6 max-w-4xl animate-fadeIn">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Incoming Booking Requests</h1>
          <p className="text-xs text-[#64748B]">Review scope, travel distance, and accept nearby customer requests</p>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-[#64748B]">
            Loading pending requests...
          </div>
        ) : requests.length === 0 ? (
          <EmptyState
            title="No Pending Booking Requests"
            description="You have responded to all incoming customer dispatch requests."
            actionLabel="Return to Dashboard"
            onAction={() => navigate('/provider/dashboard')}
          />
        ) : (
          <div className="space-y-5">
            {requests.map((req) => (
              <div
                key={req.bookingUniqueId}
                className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="px-3 py-1 bg-amber-50 text-amber-800 text-xs font-bold rounded-full border border-amber-200">
                    New Request
                  </span>
                  <span className="text-xs font-mono font-bold text-[#64748B]">
                    ID: {req.bookingUniqueId}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="block font-bold text-[#64748B] uppercase text-[10px]">
                      Service Requested
                    </span>
                    <h2 className="font-extrabold text-[#0F172A] text-lg mt-0.5">{req.serviceName}</h2>
                  </div>

                  <div>
                    <span className="block font-bold text-[#64748B] uppercase text-[10px]">
                      Customer
                    </span>
                    <p className="font-bold text-[#0F172A] text-base mt-0.5">
                      {req.customerName || 'Verified Customer'}
                    </p>
                  </div>

                  <div className="flex items-start gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/70">
                    <MapPin className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#0F172A] block">Customer Location</span>
                      <span className="text-[#64748B]">
                        {req.customerAddress} ({req.distanceKm || '2.4'} km away)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-start gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-slate-200/70">
                    <Calendar className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-[#0F172A] block">Scheduled Window</span>
                      <span className="text-[#2563EB] font-bold">
                        {req.bookingDate} at {req.bookingTime}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#64748B] block">
                      Estimated Payout Fare
                    </span>
                    <span className="text-xl font-extrabold text-[#16A34A] tabular-nums">
                      ₹{req.totalPrice || 400}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setRejectingId(req.bookingUniqueId)}
                      className="px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 text-[#DC2626] hover:bg-red-100 text-xs font-bold inline-flex items-center gap-1.5 transition"
                    >
                      <XCircle className="w-4 h-4" /> Decline
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAccept(req.bookingUniqueId)}
                      className="px-5 py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Accept Booking
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Modal
        open={Boolean(rejectingId)}
        onClose={() => setRejectingId(null)}
        title="Decline Booking Request"
        subtitle="Provide a brief note so the customer can re-assign quickly"
      >
        <div className="space-y-4">
          <textarea
            rows="3"
            placeholder="Optional reason (e.g., Currently occupied on another call)..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectingId(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#64748B]"
            >
              Keep
            </button>
            <button
              type="button"
              onClick={handleReject}
              className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-xs font-bold"
            >
              Confirm Decline
            </button>
          </div>
        </div>
      </Modal>

      <Footer />
    </div>
  );
}
