import React from 'react';
import { CheckCircle2, Clock, XCircle, Navigation } from 'lucide-react';

const STATUS_ALIASES = {
  WAITING_FOR_PROVIDER: 'WAITING_ACCEPTANCE',
  PENDING: 'WAITING_ACCEPTANCE',
  CONFIRMED: 'PROVIDER_ACCEPTED',
};

export default function StatusTimeline({ currentStatus = 'WAITING_ACCEPTANCE', history = [] }) {
  const normalizedStatus = STATUS_ALIASES[currentStatus] || currentStatus;

  const steps = [
    { key: 'BOOKING_CREATED', label: 'Booking Requested', desc: 'Your request is logged cleanly in Quick-Fix' },
    { key: 'WAITING_ACCEPTANCE', label: 'Awaiting Provider Confirmation', desc: 'Notifying your chosen nearby specialist' },
    { key: 'PROVIDER_ACCEPTED', label: 'Booking Confirmed', desc: 'Technician accepted your slot & scope' },
    { key: 'PROVIDER_EN_ROUTE', label: 'Technician On the Way', desc: 'Live GPS sharing active until arrival' },
    { key: 'IN_PROGRESS', label: 'Service In Progress', desc: 'Specialist is carrying out the work on-site' },
    { key: 'COMPLETED', label: 'Completed & Settled', desc: 'Service finished and quality verified' },
  ];

  const isTerminalError = normalizedStatus === 'CANCELLED' || normalizedStatus === 'REJECTED';

  const getStepState = (stepKey) => {
    const order = steps.map((s) => s.key);
    const currentIndex = order.indexOf(normalizedStatus);
    const stepIndex = order.indexOf(stepKey);

    if (isTerminalError) {
      return stepIndex === 0 ? 'completed' : 'pending';
    }
    if (currentIndex === -1) return stepIndex === 0 ? 'current' : 'pending';
    if (stepIndex < currentIndex) return 'completed';
    if (stepIndex === currentIndex) return 'current';
    return 'pending';
  };

  return (
    <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <h3 className="font-extrabold text-[#0F172A] text-sm sm:text-base flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#2563EB]" /> Live Service Progress
        </h3>
        <span
          className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
            isTerminalError
              ? 'text-[#DC2626] bg-red-50 border-red-200'
              : normalizedStatus === 'COMPLETED'
              ? 'text-[#16A34A] bg-emerald-50 border-emerald-200'
              : 'text-[#2563EB] bg-blue-50 border-blue-200'
          }`}
        >
          {isTerminalError ? normalizedStatus : normalizedStatus === 'COMPLETED' ? 'Completed' : 'Live Tracker'}
        </span>
      </div>

      {isTerminalError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2.5 text-xs font-semibold text-[#DC2626]">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>
            This booking was {normalizedStatus === 'REJECTED' ? 'declined by the provider' : 'cancelled'}.
          </span>
        </div>
      )}

      <div className="relative pl-6 space-y-5 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
        {steps.map((step) => {
          const state = getStepState(step.key);
          const historyEntry = history.find((h) => (STATUS_ALIASES[h.status] || h.status) === step.key);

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
                {state === 'current' && (
                  step.key === 'PROVIDER_EN_ROUTE' ? (
                    <Navigation className="w-2.5 h-2.5" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  )
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center gap-2">
                  <h4
                    className={`text-xs sm:text-sm font-bold ${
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
                      {new Date(historyEntry.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
                <p className={`text-xs mt-0.5 ${state === 'pending' ? 'text-slate-400' : 'text-[#64748B]'}`}>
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
