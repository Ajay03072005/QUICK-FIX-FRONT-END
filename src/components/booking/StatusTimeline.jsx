import React from 'react';
import { CheckCircle2, Clock, XCircle, Navigation, MapPin } from 'lucide-react';

const STATUS_LEVEL = {
  WAITING_FOR_PROVIDER: 0,
  WAITING_ACCEPTANCE: 0,
  PENDING: 0,
  BOOKING_CREATED: 0,
  PROVIDER_SELECTED: 0,
  CONFIRMED: 2,
  PROVIDER_ACCEPTED: 2,
  PROVIDER_EN_ROUTE: 3,
  PROVIDER_NEARBY: 4,
  PROVIDER_ARRIVED: 5,
  IN_PROGRESS: 6,
  COMPLETED: 7,
};

export default function StatusTimeline({ currentStatus = 'WAITING_FOR_PROVIDER', history = [] }) {
  const upperStatus = String(currentStatus || 'WAITING_FOR_PROVIDER').toUpperCase();
  const isTerminalError = [
    'CANCELLED',
    'CUSTOMER_CANCELLED',
    'PROVIDER_CANCELLED',
    'REJECTED',
    'PROVIDER_REJECTED',
  ].includes(upperStatus);

  const steps = [
    { level: 1, key: 'CONFIRMED', label: 'Booking Confirmed', desc: 'Specialist accepted your service booking' },
    { level: 2, key: 'PREPARING', label: 'Provider Getting Ready', desc: 'Gathering tools & initializing live route' },
    { level: 3, key: 'PROVIDER_EN_ROUTE', label: 'Provider On The Way', desc: 'Live GPS location active while travelling' },
    { level: 4, key: 'PROVIDER_NEARBY', label: 'Provider Nearby', desc: 'Technician is under 350m from your location' },
    { level: 5, key: 'PROVIDER_ARRIVED', label: 'Provider Arrived', desc: 'Technician reached your service doorstep' },
    { level: 6, key: 'IN_PROGRESS', label: 'Service Started', desc: 'Diagnostic and work underway on-site' },
    { level: 7, key: 'COMPLETED', label: 'Service Completed', desc: 'Job completed and invoice finalized' },
  ];

  const activeLevel = isTerminalError ? 0 : STATUS_LEVEL[upperStatus] ?? 0;

  const getStepState = (step) => {
    if (isTerminalError) return 'pending';
    if (activeLevel === 0) return 'pending';
    if (activeLevel > step.level) return 'completed';
    if (activeLevel === step.level) {
      return step.level === 7 ? 'completed' : 'current';
    }
    return 'pending';
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
        <h3 className="font-extrabold text-[#0F172A] text-sm flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#2563EB]" /> Real-Time Progress
        </h3>
        <span
          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
            isTerminalError
              ? 'text-[#DC2626] bg-red-50 border-red-200'
              : upperStatus === 'COMPLETED'
              ? 'text-[#16A34A] bg-emerald-50 border-emerald-200'
              : activeLevel === 0
              ? 'text-amber-800 bg-amber-50 border-amber-200'
              : 'text-[#2563EB] bg-blue-50 border-blue-200'
          }`}
        >
          {isTerminalError
            ? upperStatus.replaceAll('_', ' ')
            : activeLevel === 0
            ? 'Awaiting Confirmation'
            : upperStatus === 'COMPLETED'
            ? 'Completed'
            : 'Live Updates'}
        </span>
      </div>

      {isTerminalError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs font-semibold text-[#DC2626]">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>Booking was {upperStatus.includes('REJECT') ? 'declined' : 'cancelled'}.</span>
        </div>
      )}

      <div className="relative pl-6 space-y-4 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
        {steps.map((step) => {
          const state = getStepState(step);
          const historyEntry = history.find((h) => h.status === step.key);

          return (
            <div key={step.key} className="relative flex items-start gap-3">
              <div
                className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                  state === 'completed'
                    ? 'bg-[#16A34A] text-white ring-4 ring-emerald-50'
                    : state === 'current'
                    ? 'bg-[#2563EB] text-white ring-4 ring-[#2563EB]/20'
                    : 'bg-white border-2 border-slate-300 text-transparent'
                }`}
              >
                {state === 'completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                {state === 'current' &&
                  (step.key === 'PROVIDER_EN_ROUTE' ? (
                    <Navigation className="w-2.5 h-2.5" />
                  ) : step.key === 'PROVIDER_NEARBY' ? (
                    <MapPin className="w-2.5 h-2.5" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  ))}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center gap-2">
                  <h4
                    className={`text-xs font-bold ${
                      state === 'completed'
                        ? 'text-[#0F172A]'
                        : state === 'current'
                        ? 'text-[#2563EB] font-extrabold'
                        : 'text-[#64748B]/70'
                    }`}
                  >
                    {step.label}
                  </h4>
                  {historyEntry?.time && (
                    <span className="text-[11px] font-medium text-[#64748B] tabular-nums shrink-0">
                      {new Date(historyEntry.time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                </div>
                <p className={`text-[11px] mt-0.5 ${state === 'pending' ? 'text-slate-400' : 'text-[#64748B]'}`}>
                  {step.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
