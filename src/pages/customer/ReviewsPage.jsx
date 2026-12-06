import React, { useState, useEffect } from 'react';
import { Star, Loader2, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import StarRating from '../../components/common/StarRating';
import EmptyState from '../../components/common/EmptyState';
import { Modal } from '../../components/ui/UiPrimitives';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { reviewApi } from '../../api/reviewApi';
import { bookingApi } from '../../api/bookingApi';

export default function ReviewsPage() {
  const { user } = useAuth();
  const { showToast } = useNotification();
  const navigate = useNavigate();
  const customerId = user?.uniqueId || user?.customerUniqueId || '';

  const [reviews, setReviews] = useState([]);
  const [completedBookings, setCompletedBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    if (!customerId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [revData, bkgData] = await Promise.all([
        reviewApi.getCustomerReviews(customerId),
        bookingApi.getCustomerBookings(customerId),
      ]);
      setReviews(Array.isArray(revData) ? revData : []);
      const completed = (bkgData || []).filter((b) => b.status === 'COMPLETED');
      setCompletedBookings(completed);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [customerId]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!selectedBookingId) {
      showToast('Please select a completed booking to review', 'error');
      return;
    }
    try {
      setSubmitting(true);
      await reviewApi.createReview(customerId, {
        bookingUniqueId: selectedBookingId,
        rating: Number(rating),
        comment,
      });
      showToast('Review submitted successfully!', 'success');
      setShowModal(false);
      setSelectedBookingId('');
      setComment('');
      setRating(5);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit review', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6 max-w-4xl animate-fadeIn">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">My Service Reviews</h1>
            <p className="text-xs text-[#64748B]">Ratings and feedback shared for completed services</p>
          </div>
          {completedBookings.length > 0 && (
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
              <Plus className="w-4 h-4" /> Write a Review
            </button>
          )}
        </div>

        {loading ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
            <Loader2 className="w-6 h-6 animate-spin text-[#2563EB] mx-auto mb-2" />
            <p className="text-xs text-[#64748B]">Loading reviews...</p>
          </div>
        ) : reviews.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No reviews submitted yet"
            description="Complete a service appointment to share feedback on your technician."
            actionLabel={completedBookings.length > 0 ? 'Write a Review' : 'View My Bookings'}
            onAction={() =>
              completedBookings.length > 0 ? setShowModal(true) : navigate('/customer/bookings')
            }
          />
        ) : (
          <div className="space-y-4">
            {reviews.map((rev) => (
              <div
                key={rev.uniqueId}
                className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-extrabold text-[#0F172A] text-base">
                      {rev.providerName || 'Quick-Fix Partner'}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Booking: #{rev.bookingUniqueId} •{' '}
                      {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : 'Recent'}
                    </p>
                  </div>
                  <StarRating rating={rev.rating} size="md" />
                </div>
                {rev.comment && (
                  <p className="text-xs text-[#0F172A] bg-[#F8FAFC] p-4 rounded-xl border border-slate-200/70 leading-relaxed">
                    "{rev.comment}"
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Leave a Service Review"
        subtitle="Help others choose reliable technicians in your neighborhood"
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1.5">
              Select Completed Booking
            </label>
            <select
              value={selectedBookingId}
              onChange={(e) => setSelectedBookingId(e.target.value)}
              className="w-full text-xs p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              required
            >
              <option value="">-- Choose Booking --</option>
              {completedBookings.map((b) => (
                <option key={b.bookingUniqueId} value={b.bookingUniqueId}>
                  #{b.bookingUniqueId} - {b.serviceName || 'Service'} ({b.bookingDate})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1.5">Rating</label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`p-2 rounded-xl transition ${
                    rating >= star
                      ? 'text-[#F59E0B] bg-amber-50 border border-amber-200'
                      : 'text-slate-300 bg-[#F8FAFC] border border-slate-200'
                  }`}
                >
                  <Star className="w-5 h-5 fill-current" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F172A] mb-1.5">Feedback Comments</label>
            <textarea
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share details about punctuality, repair quality, and professionalism..."
              className="w-full text-xs p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#64748B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold disabled:opacity-50 flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit Review
            </button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}
