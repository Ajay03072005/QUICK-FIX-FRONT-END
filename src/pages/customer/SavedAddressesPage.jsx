import React, { useState, useEffect, useCallback } from 'react';
import { Home, Briefcase, Building, Plus, Trash2, Edit3, Save } from 'lucide-react';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import EmptyState from '../../components/common/EmptyState';
import { Modal } from '../../components/ui/UiPrimitives';
import LocationPickerMap from '../../components/map/LocationPickerMap';
import { customerApi } from '../../api/customerApi';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { applyPickedLocationToForm, composeAddressLine1, geocodeAddress } from '../../utils/addressGeocoding';
import { useBooking } from '../../context/BookingContext';

export default function SavedAddressesPage() {
  const [addresses, setAddresses] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [saving, setSaving] = useState(false);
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
  const { showToast } = useNotification();
  const { user } = useAuth();
  const { bookingDraft, updateDraft } = useBooking();

  const fetchAddresses = () => {
    if (user?.customerUniqueId) {
      customerApi.getSavedAddresses(user.customerUniqueId).then(setAddresses).catch(() => setAddresses([]));
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, [user?.customerUniqueId]);

  const handleMapLocationPicked = useCallback((picked) => {
    setNewAddr((current) => applyPickedLocationToForm(current, picked));
  }, []);

  const handleDelete = (id) => {
    customerApi.deleteSavedAddress(user.customerUniqueId, id).then(() => {
      showToast('Address removed', 'info');
      fetchAddresses();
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

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...newAddr,
        addressLine1: composeAddressLine1(newAddr.doorNo, newAddr.addressLine1),
      };
      const coordinates = await resolveCoordinatesForSave(payload);
      await customerApi.addSavedAddress(user.customerUniqueId, { ...payload, ...coordinates });
      showToast('New address saved', 'success');
      setShowAddModal(false);
      fetchAddresses();
    } catch {
      showToast('Could not locate that address. Check the map pin or PIN code.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (address) => {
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

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...newAddr,
        addressLine1: composeAddressLine1(newAddr.doorNo, newAddr.addressLine1),
      };
      const coordinates = await resolveCoordinatesForSave(payload);
      await customerApi.updateSavedAddress(user.customerUniqueId, editingAddress.uniqueId, {
        ...payload,
        ...coordinates,
      });
      showToast('Address updated successfully', 'success');
      setEditingAddress(null);
      setShowAddModal(false);
      if (bookingDraft.address?.id === editingAddress.id) {
        updateDraft({
          address: { ...editingAddress, ...payload, ...coordinates },
          bookingUniqueId: undefined,
          provider: null,
        });
      }
      fetchAddresses();
    } catch {
      showToast('Could not update this address. Try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const getIcon = (label) => {
    const l = String(label || '').toUpperCase();
    if (l === 'OFFICE') return Briefcase;
    if (l === 'OTHER') return Building;
    return Home;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 max-w-5xl space-y-6 animate-fadeIn">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">Saved Addresses</h1>
            <p className="text-xs text-[#64748B]">Manage home, office, and family service locations</p>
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
                latitude: null,
                longitude: null,
              });
              setShowAddModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-xl shadow-xs transition"
          >
            <Plus className="w-4 h-4" /> Add New Address
          </button>
        </div>

        {addresses.length === 0 ? (
          <EmptyState
            title="No saved addresses yet"
            description="Save your primary addresses so you can book services in seconds."
            actionLabel="Add Address"
            onAction={() => setShowAddModal(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {addresses.map((addr) => {
              const Icon = getIcon(addr.label);
              return (
                <div
                  key={addr.id}
                  className="bg-white p-6 rounded-2xl border border-slate-200/90 qf-card-hover flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-xl bg-[#14213D]/8 text-[#14213D] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </span>
                      <div>
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
                          {addr.label || 'HOME'}
                        </span>
                        {addr.isDefault && (
                          <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#2563EB] border border-blue-200">
                            Default
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(addr)}
                        className="p-2 rounded-xl text-[#64748B] hover:text-[#2563EB] hover:bg-blue-50 transition"
                        aria-label="Edit address"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(addr.uniqueId || addr.id)}
                        className="p-2 rounded-xl text-[#64748B] hover:text-[#DC2626] hover:bg-red-50 transition"
                        aria-label="Delete address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-[#64748B] space-y-1">
                    <p className="text-sm font-bold text-[#0F172A]">{addr.addressLine1}</p>
                    {addr.addressLine2 && <p>{addr.addressLine2}</p>}
                    <p>
                      {addr.city}, {addr.state} – {addr.postalCode}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Modal
        open={showAddModal || Boolean(editingAddress)}
        maxWidth="max-w-2xl"
        onClose={() => {
          setShowAddModal(false);
          setEditingAddress(null);
        }}
        title={editingAddress ? 'Edit Service Address' : 'Add Service Address'}
        subtitle="Pin your exact entrance on the map or use GPS — drag map to adjust"
      >
        <form onSubmit={editingAddress ? handleUpdate : handleAddSubmit} className="space-y-4">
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
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : editingAddress ? 'Update' : 'Save Address'}
            </button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}
