import React, { useState } from 'react';
import { CreditCard, Loader2, Lock } from 'lucide-react';
import { paymentApi } from '../../api/paymentApi';
import { useNotification } from '../../context/NotificationContext';

export default function RazorpayCheckoutButton({ booking, onPaymentSuccess, onPaymentError }) {
  const [loading, setLoading] = useState(false);
  const { showToast } = useNotification();

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleInitiatePayment = async () => {
    setLoading(true);
    try {
      const order = await paymentApi.createOrder(
        booking.bookingUniqueId || booking.uniqueId,
        booking.customerUniqueId
      );
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay || !order.keyId || !order.razorpayOrderId) {
        throw new Error('Razorpay checkout is not configured.');
      }

      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amountInPaise,
        currency: order.currency || 'INR',
        name: 'Quick-Fix Local Services',
        description: `Payment for ${order.serviceName || 'Booking'}`,
        order_id: order.razorpayOrderId,
        prefill: {
          name: order.customerName || '',
          email: order.customerEmail || '',
          contact: order.customerPhone || '',
        },
        theme: { color: '#14213D' },
        handler: async (response) => {
          try {
            const verification = await paymentApi.verifyPayment({
              paymentUniqueId: order.paymentUniqueId,
              bookingUniqueId: order.bookingUniqueId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              customerUniqueId: booking.customerUniqueId,
            });
            if (!verification.verified) throw new Error('Payment could not be verified.');
            showToast('Payment verified by the server.', 'success');
            onPaymentSuccess?.(verification);
          } catch (error) {
            showToast(error.response?.data?.message || error.message || 'Payment verification failed.', 'error');
            onPaymentError?.(error);
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
            showToast('Payment window closed before checkout completed.', 'warning');
          },
        },
      });
      checkout.on('payment.failed', (event) => {
        setLoading(false);
        showToast(event.error?.description || 'Payment failed.', 'error');
        onPaymentError?.(event.error);
      });
      checkout.open();
    } catch (error) {
      setLoading(false);
      showToast(error.response?.data?.message || error.message || 'Failed to initialize payment.', 'error');
      onPaymentError?.(error);
    }
  };

  return (
    <button
      type="button"
      onClick={handleInitiatePayment}
      disabled={loading}
      className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold py-3.5 px-6 rounded-xl shadow-md transition active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-60 tabular-nums"
    >
      {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CreditCard className="w-5 h-5" />}
      <span>{loading ? 'Processing payment…' : `Pay ₹${(Number(booking.totalAmount || booking.totalPrice) || 0).toFixed(2)} Online`}</span>
      {!loading && <Lock className="w-4 h-4 ml-auto opacity-80" />}
    </button>
  );
}
