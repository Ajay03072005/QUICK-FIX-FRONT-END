import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle2, Loader2 } from 'lucide-react';
import ProviderPortalNav from '../../components/provider/ProviderPortalNav';
import Footer from '../../components/common/Footer';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import { providerApi } from '../../api/providerApi';

const DAY_MAP = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ProviderAvailabilityPage() {
  const { user } = useAuth();
  const { showToast } = useNotification();
  const providerId = user?.uniqueId || user?.providerUniqueId || '';

  const [schedule, setSchedule] = useState({
    Monday: { active: true, start: '09:00', end: '19:00' },
    Tuesday: { active: true, start: '09:00', end: '19:00' },
    Wednesday: { active: true, start: '09:00', end: '19:00' },
    Thursday: { active: true, start: '09:00', end: '19:00' },
    Friday: { active: true, start: '09:00', end: '19:00' },
    Saturday: { active: true, start: '10:00', end: '17:00' },
    Sunday: { active: false, start: '09:00', end: '17:00' },
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadSchedule() {
      if (!providerId) return;
      try {
        setLoading(true);
        const data = await providerApi.getSchedule(providerId);
        if (data && data.length > 0) {
          setSchedule((prev) => {
            const nextSched = { ...prev };
            data.forEach((item) => {
              const dayName = DAY_MAP[item.weekday];
              if (dayName) {
                nextSched[dayName] = {
                  active: item.isWorkingDay ?? item.workingDay ?? false,
                  start: item.startTime ? item.startTime.substring(0, 5) : '09:00',
                  end: item.endTime ? item.endTime.substring(0, 5) : '19:00',
                };
              }
            });
            return nextSched;
          });
        }
      } catch {
        // default fallback preserved
      } finally {
        setLoading(false);
      }
    }
    loadSchedule();
  }, [providerId]);

  const toggleDay = (day) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], active: !prev[day].active },
    }));
  };

  const handleTimeChange = (day, field, value) => {
    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = Object.keys(schedule).map((dayName) => {
        const weekdayIndex = DAY_MAP.indexOf(dayName);
        const item = schedule[dayName];
        return {
          weekday: weekdayIndex,
          startTime: item.start.length === 5 ? `${item.start}:00` : item.start,
          endTime: item.end.length === 5 ? `${item.end}:00` : item.end,
          isWorkingDay: item.active,
        };
      });

      await providerApi.saveSchedule(providerId, payload);
      showToast('Working hours schedule saved successfully!', 'success');
    } catch (err) {
      showToast('Failed to save schedule: ' + (err.response?.data?.message || err.message), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <ProviderPortalNav />

      <main className="container mx-auto px-4 lg:px-8 py-8 flex-1 space-y-6 max-w-3xl animate-fadeIn">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A]">Weekly Working Hours</h1>
            <p className="text-xs text-[#64748B]">
              Define your standard weekly availability for automatic booking matching
            </p>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs rounded-xl shadow-sm transition disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Weekly Schedule'}
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 text-xs text-[#64748B]">
            Loading schedule...
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs divide-y divide-slate-100 overflow-hidden">
            {Object.entries(schedule).map(([day, config]) => (
              <div
                key={day}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`w-11 h-6 rounded-full p-0.5 transition ${
                      config.active ? 'bg-[#16A34A]' : 'bg-slate-300'
                    }`}
                    aria-label={`Toggle ${day}`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        config.active ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                  <div>
                    <span className="text-sm font-extrabold text-[#0F172A] block">{day}</span>
                    <span className="text-[11px] font-semibold text-[#64748B]">
                      {config.active ? 'Available for jobs' : 'Day off'}
                    </span>
                  </div>
                </div>

                {config.active && (
                  <div className="flex items-center gap-2.5 text-xs">
                    <Clock className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <input
                      type="time"
                      value={config.start}
                      onChange={(e) => handleTimeChange(day, 'start', e.target.value)}
                      className="p-2 rounded-xl border border-slate-200 bg-[#F8FAFC] font-bold text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                    <span className="text-[#64748B] font-semibold">to</span>
                    <input
                      type="time"
                      value={config.end}
                      onChange={(e) => handleTimeChange(day, 'end', e.target.value)}
                      className="p-2 rounded-xl border border-slate-200 bg-[#F8FAFC] font-bold text-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
