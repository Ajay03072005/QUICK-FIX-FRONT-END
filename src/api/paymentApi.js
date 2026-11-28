import axiosInstance from './axiosInstance';

export const paymentApi = {
  // Create or reuse payment order
  createOrder: async (bookingUniqueId, customerUniqueId) => {
    const res = await axiosInstance.post('/payments/orders', { bookingUniqueId, customerUniqueId });
    return res.data;
  },

  // Verify Razorpay payment signature
  verifyPayment: async (verificationPayload) => {
    const res = await axiosInstance.post('/payments/verify', verificationPayload);
    return res.data;
  },

  // Fetch payment by booking unique ID
  getBookingPayment: async (bookingUniqueId) => {
    const res = await axiosInstance.get(`/bookings/${bookingUniqueId}/payment`);
    return res.data;
  },

  // Fetch payment details by payment unique ID
  getPaymentDetails: async (paymentUniqueId) => {
    const res = await axiosInstance.get(`/payments/${paymentUniqueId}`);
    return res.data;
  }
};
