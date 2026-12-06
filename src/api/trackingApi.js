import axiosInstance from './axiosInstance';

const normalizeLocation = (location) =>
  location
    ? {
        ...location,
        lat: location.latitude,
        lng: location.longitude,
      }
    : null;

export const trackingApi = {
  getLatest: async (bookingUniqueId) => {
    const res = await axiosInstance.get(`/bookings/${bookingUniqueId}/tracking/latest`);
    return res.status === 204 ? null : normalizeLocation(res.data);
  },

  getHistory: async (bookingUniqueId) => {
    const res = await axiosInstance.get(`/bookings/${bookingUniqueId}/tracking/history`);
    return Array.isArray(res.data) ? res.data.map(normalizeLocation) : [];
  },

  sendLocation: async (bookingUniqueId, location) => {
    const res = await axiosInstance.post(`/bookings/${bookingUniqueId}/tracking/location`, location);
    return normalizeLocation(res.data);
  },

  startSession: async (bookingUniqueId) => {
    const res = await axiosInstance.post(`/bookings/${bookingUniqueId}/tracking/session/start`);
    return normalizeLocation(res.data);
  },

  stopSession: async (bookingUniqueId) => {
    const res = await axiosInstance.post(`/bookings/${bookingUniqueId}/tracking/session/stop`);
    return normalizeLocation(res.data);
  },
};
