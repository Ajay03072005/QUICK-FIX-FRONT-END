import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Plus,
  Calendar,
  Clock,
  ChevronRight,
  CheckCircle2,
  Home,
  Briefcase,
  Building,
  Pencil,
  Save,
} from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import BookingStepper from '../../components/booking/BookingStepper';
import PriceBreakdown from '../../components/booking/PriceBreakdown';
import { Modal } from '../../components/ui/UiPrimitives';
import LocationPickerMap from '../../components/map/LocationPickerMap';
import { useBooking } from '../../context/BookingContext';
import { customerApi } from '../../api/customerApi';
import { useAuth } from '../../context/AuthContext';
import { useNotification } from '../../context/NotificationContext';
import { serviceApi } from '../../api/serviceApi';
import { applyPickedLocationToForm, composeAddressLine1, geocodeAddress } from '../../utils/addressGeocoding';

export default function SelectAddressPage() {
  const { user } = useAuth();
  const { showToast } = useNotification();
  const { bookingDraft, updateDraft } = useBooking();
  const [addresses, setAddresses] = useState([]);
  const [selectedAddrId, setSelectedAddrId] = useState(bookingDraft.address?.id || null);
  const [date, setDate] = useState(
    bookingDraft.bookingDate || new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [timeSlot, setTimeSlot] = useState(bookingDraft.bookingTime || '10:30 AM - 11:30 AM');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newAddr, setNewAddr] = useState({
    label: 'HOME',
    doorNo: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    latitude: null,
    longitude: null,
  });
  const [editingAddress, setEditingAddress] = useState(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const navigate = useNavigate();

  const handleMapLocationPicked = useCallback((picked) => {
    setNewAddr((current) => applyPickedLocationToForm(current, picked));
  }, []);

  useEffect(() => {
    if (user?.customerUniqueId) {
      customerApi.getSavedAddresses(user.customerUniqueId).then((data) => {
        setAddresses(data || []);
        if (data && data.length > 0) {
          const matched = bookingDraft.address ? data.find((a) => a.id === bookingDraft.address.id) : null;
          const current = matched || data[0];
          setSelectedAddrId(current.id);
          updateDraft({ address: current });
        }
      });
    }
  }, [user?.customerUniqueId]);

  useEffect(() => {
    if (
      bookingDraft.service?.uniqueId &&
      (!bookingDraft.serviceCharge || Number(bookingDraft.serviceCharge) <= 0 || !bookingDraft.pricingSelection)
    ) {
      serviceApi
        .getPricingConfig(bookingDraft.service.uniqueId)
        .then((config) => {
          if (!config) return;
          const initialOpts = [];
          if (Array.isArray(config.optionGroups)) {
            config.optionGroups.forEach((grp) => {
              if (Array.isArray(grp.options) && grp.options.length > 0 && grp.isRequired) {
                initialOpts.push({ groupId: grp.id, optionIds: [grp.options[0].id] });
              }
            });
          }
          const defaultPkgId =
            Array.isArray(config.packages) && config.packages.length > 0 ? config.packages[0].id : null;
          const payload = {
            serviceUniqueId: bookingDraft.service.uniqueId,
            packageId: defaultPkgId,
            selectedOptions: initialOpts,
            quantities: [],
          };
          return serviceApi.calculatePrice(payload).then((calc) => {
            const subtotal =
              calc?.subtotal != null && Number(calc.subtotal) > 0
                ? Number(calc.subtotal)
                : Number(bookingDraft.service.startingPrice) > 0
                ? Number(bookingDraft.service.startingPrice)
                : 300;
            updateDraft({
              serviceCharge: subtotal,
              pricingSelection: payload,
              priceBreakdown: calc?.breakdown || [],
            });
          });
        })
        .catch(() => {});
    }
  }, [bookingDraft.service?.uniqueId]);

  const handleSelectAddress = (addr) => {
    setSelectedAddrId(addr.id);
    const changedAddress = bookingDraft.address?.id !== addr.id;
    updateDraft({
      address: addr,
      ...(changedAddress ? { bookingUniqueId: undefined, provider: null } : {}),
    });
  };

  const resolveCoordinatesForSave = async (addrForm) => {
    const lat = Number(addrForm.latitude);
    const lng = Number(addrForm.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
      return { latitude: lat, longitude: lng };
    }
    return geocodeAddress(addrForm);
  };

  const handleAddNewAddress = async (e) => {
    e.preventDefault();
    setSavingAddress(true);
    try {
      const payload = {
        ...newAddr,
        addressLine1: composeAddressLine1(newAddr.doorNo, newAddr.addressLine1),
      };
      const coordinates = await resolveCoordinatesForSave(payload);
      const created = await customerApi.addSavedAddress(user.customerUniqueId, {
        ...payload,
        ...coordinates,
      });
      setAddresses([created, ...addresses]);
      handleSelectAddress(created);
      setShowAddModal(false);
      setNewAddr({
        label: 'HOME',
        doorNo: '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        state: '',
        postalCode: '',
        latitude: null,
        longitude: null,
      });
      showToast('Address added cleanly!', 'success');
    } catch {
      showToast('Could not locate that address. Check map pin or PIN code.', 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const startEditingAddress = (event, address) => {
    event.stopPropagation();
    setEditingAddress(address);
    setNewAddr({
      label: address.type || address.label || 'HOME',
      doorNo: '',
      addressLine1: address.addressLine1 || '',
      addressLine2: address.addressLine2 || '',
      city: address.city || '',
      state: address.state || '',
      postalCode: address.postalCode || '',
      country: address.country || 'India',
      latitude: address.latitude,
      longitude: address.longitude,
      isDefault: address.isDefault,
    });
  };

  const handleUpdateAddress = async (event) => {
    event.preventDefault();
    if (!user?.customerUniqueId || !editingAddress?.uniqueId) return;
    setSavingAddress(true);
    try {
      const payload = {
        ...newAddr,
        addressLine1: composeAddressLine1(newAddr.doorNo, newAddr.addressLine1),
      };
      const coordinates = await resolveCoordinatesForSave(payload);
      const updated = await customerApi.updateSavedAddress(
        user.customerUniqueId,
        editingAddress.uniqueId,
        { ...payload, ...coordinates }
      );
      setAddresses((current) =>
        current.map((address) => (address.id === editingAddress.id ? updated : address))
      );
      if (bookingDraft.address?.id === editingAddress.id) {
        updateDraft({ address: updated, bookingUniqueId: undefined, provider: null });
      }
      setEditingAddress(null);
      showToast('Address updated successfully.', 'success');
    } catch {
      showToast('Could not update this address. Please try again.', 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const timeSlots = [
    '09:00 AM - 10:00 AM',
    '10:30 AM - 11:30 AM',
    '01:00 PM - 02:00 PM',
    '03:30 PM - 04:30 PM',
    '05:00 PM - 06:00 PM',
  ];

  const handleContinue = () => {
    const chosenAddr = addresses.find((a) => a.id === selectedAddrId) || addresses[0];
    if (!chosenAddr) {
      showToast('Please select or add a service address.', 'error');
      return;
    }
    const appointmentChanged =
      bookingDraft.address?.id !== chosenAddr?.id ||
      bookingDraft.bookingDate !== date ||
      bookingDraft.bookingTime !== timeSlot;
    updateDraft({
      address: chosenAddr,
      bookingDate: date,
      bookingTime: timeSlot,
      ...(appointmentChanged ? { bookingUniqueId: undefined, provider: null } : {}),
    });
    navigate('/customer/provider-selection');
  };

  const getAddressIcon = (label) => {
    const l = String(label || '').toUpperCase();
    if (l === 'OFFICE') return Briefcase;
    if (l === 'OTHER') return Building;
    return Home;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6 animate-fadeIn">
        <BookingStepper currentStep={2} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Left Selection Column */}
          <div className="lg:col-span-8 space-y-6">
            {/* Address Selector */}
            <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200/90 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h1 className="text-lg sm:text-xl font-extrabold text-[#0F172A]">Select Service Address</h1>
                  <p className="text-xs text-[#64748B]">Choose where your verified specialist should arrive</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingAddress(null);
                    setNewAddr({
                      label: 'HOME',
                      addressLine1: '',
                      addressLine2: '',
                      city: '',
                      state: '',
                      postalCode: '',
                    });
                    setShowAddModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold transition"
                >
                  <Plus className="w-4 h-4" /> Add New Address
                </button>
              </div>

              {addresses.length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#F8FAFC] border border-dashed border-slate-300 text-center space-y-3">
                  <MapPin className="w-8 h-8 text-[#2563EB] mx-auto" />
                  <p className="text-sm font-bold text-[#0F172A]">No saved addresses yet</p>
                  <p className="text-xs text-[#64748B]">Add your home or workplace address to find nearby pros.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((addr) => {
                    const isSelected = selectedAddrId === addr.id;
                    const Icon = getAddressIcon(addr.label);
                    return (
                      <div
                        key={addr.id}
                        onClick={() => handleSelectAddress(addr)}
                        className={`p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'border-[#2563EB] bg-blue-50/40 ring-2 ring-[#2563EB]/20'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                isSelected ? 'bg-[#2563EB] text-white' : 'bg-[#F8FAFC] text-[#14213D]'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </span>
                            <span className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
                              {addr.label || 'HOME'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => startEditingAddress(e, addr)}
                            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#2563EB] hover:bg-blue-50 transition"
                            aria-label="Edit address"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-xs text-[#64748B] space-y-0.5">
                          <p className="font-semibold text-[#0F172A]">{addr.addressLine1}</p>
                          {addr.addressLine2 && <p>{addr.addressLine2}</p>}
                          <p>
                            {addr.city}, {addr.state} – {addr.postalCode}
                          </p>
                        </div>

                        {isSelected && (
                          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#2563EB] pt-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Selected Service Location
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Date & Time Slot */}
            <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200/90 shadow-xs space-y-5">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-extrabold text-[#0F172A] flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#2563EB]" /> Schedule Date & Arrival Slot
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">Pick your preferred visit window</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0F172A] mb-1.5">
                    Service Date
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-[#F8FAFC] text-sm font-semibold text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0F172A] mb-1.5">
                    Preferred Slot
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {timeSlots.map((slot) => {
                      const active = timeSlot === slot;
                      return (
                        <button
                          type="button"
                          key={slot}
                          onClick={() => setTimeSlot(slot)}
                          className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition ${
                            active
                              ? 'border-[#2563EB] bg-blue-50/70 text-[#14213D] ring-1 ring-[#2563EB]'
                              : 'border-slate-200 bg-[#F8FAFC] text-[#64748B] hover:border-slate-300'
                          }`}
                        >
                          <Clock className={`w-3.5 h-3.5 ${active ? 'text-[#2563EB]' : 'text-[#64748B]'}`} />
                          <span>{slot}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Summary Sidebar */}
          <div className="lg:col-span-4 space-y-5">
            <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-5 sticky top-24">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] block">
                  Booking Draft
                </span>
                <h3 className="text-base font-extrabold text-[#0F172A] mt-0.5">
                  {bookingDraft.service?.name || 'Home Service'}
                </h3>
                <p className="text-xs text-[#64748B] mt-1">
                  {date} • {timeSlot}
                </p>
              </div>

              <PriceBreakdown
                serviceCharge={bookingDraft.serviceCharge ?? bookingDraft.service?.startingPrice ?? 0}
                distanceKm={bookingDraft.distanceKm ?? 0}
                distanceCharge={bookingDraft.distanceCharge ?? 0}
                totalPrice={
                  Number(bookingDraft.serviceCharge ?? bookingDraft.service?.startingPrice ?? 0) +
                  Number(bookingDraft.distanceCharge ?? 0)
                }
              />

              <button
                type="button"
                onClick={handleContinue}
                className="w-full py-3.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm rounded-xl shadow-md shadow-[#2563EB]/20 transition active:scale-[0.98] flex items-center justify-center gap-2"
              >
                Find Nearby Providers <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Add / Edit Address Modal */}
      <Modal
        open={showAddModal || Boolean(editingAddress)}
        maxWidth="max-w-2xl"
        onClose={() => {
          setShowAddModal(false);
          setEditingAddress(null);
        }}
        title={editingAddress ? 'Edit Service Address' : 'Add New Service Address'}
        subtitle="Pin your exact entrance on the map or use GPS — drag map to adjust"
      >
        <form onSubmit={editingAddress ? handleUpdateAddress : handleAddNewAddress} className="space-y-4">
          <LocationPickerMap
            initialLatitude={newAddr.latitude}
            initialLongitude={newAddr.longitude}
            autoDetectOnMount={!editingAddress && !Number.isFinite(Number(newAddr.latitude))}
            onSelectLocation={handleMapLocationPicked}
            height="220px"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-2">
              {['HOME', 'OFFICE', 'OTHER'].map((lbl) => (
                <button
                  type="button"
                  key={lbl}
                  onClick={() => setNewAddr({ ...newAddr, label: lbl })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    newAddr.label === lbl
                      ? 'bg-[#14213D] text-white border-[#14213D]'
                      : 'bg-[#F8FAFC] text-[#64748B] border-slate-200'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              placeholder="Door / Flat / House No."
              value={newAddr.doorNo || ''}
              onChange={(e) => setNewAddr({ ...newAddr, doorNo: e.target.value })}
              className="p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <input
              type="text"
              required
              placeholder="Street / Road / Building *"
              value={newAddr.addressLine1}
              onChange={(e) => setNewAddr({ ...newAddr, addressLine1: e.target.value })}
              className="sm:col-span-2 p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <input
            type="text"
            placeholder="Area / Landmark"
            value={newAddr.addressLine2}
            onChange={(e) => setNewAddr({ ...newAddr, addressLine2: e.target.value })}
            className="w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />

          <div className="grid grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              placeholder="City *"
              value={newAddr.city}
              onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
              className="w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <input
              type="text"
              required
              placeholder="State *"
              value={newAddr.state}
              onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
              className="w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <input
              type="text"
              required
              placeholder="PIN *"
              value={newAddr.postalCode}
              onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })}
              className="w-full p-3 bg-[#F8FAFC] border border-slate-200 rounded-xl text-xs text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowAddModal(false);
                setEditingAddress(null);
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#64748B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAddress}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {savingAddress ? 'Saving...' : editingAddress ? 'Update Address' : 'Save Address'}
            </button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}
