import React from 'react';
import { Check } from 'lucide-react';

export default function BookingStepper({ currentStep = 1 }) {
  const steps = [
    { number: 1, title: 'Select Service' },
    { number: 2, title: 'Service Address' },
    { number: 3, title: 'Date & Slot' },
    { number: 4, title: 'Choose Provider' },
    { number: 5, title: 'Confirm & Track' },
  ];

  const activeStep = steps.find((s) => s.number === currentStep) || steps[0];

  return (
    <div className="w-full bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] mb-6">
      {/* Mobile compact header */}
      <div className="flex sm:hidden items-center justify-between mb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
          Step {currentStep} of {steps.length}
        </span>
        <span className="text-xs font-extrabold text-[#14213D]">{activeStep.title}</span>
      </div>

      <div className="flex items-center justify-between relative max-w-4xl mx-auto">
        <div className="absolute top-4 left-6 right-6 h-1 bg-slate-200 rounded-full z-0 hidden sm:block" />
        <div
          className="absolute top-4 left-6 h-1 bg-[#2563EB] rounded-full z-0 transition-all duration-500 hidden sm:block"
          style={{
            width: `calc(${Math.max(0, ((currentStep - 1) / (steps.length - 1)) * 100)}% - 24px)`,
          }}
        />

        {steps.map((step) => {
          const isCompleted = currentStep > step.number;
          const isCurrent = currentStep === step.number;

          return (
            <div key={step.number} className="relative z-10 flex flex-col items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 tabular-nums ${
                  isCompleted
                    ? 'bg-[#16A34A] text-white shadow-sm'
                    : isCurrent
                    ? 'bg-[#14213D] text-white ring-4 ring-[#2563EB]/20 shadow-md'
                    : 'bg-white text-[#64748B] border-2 border-slate-200'
                }`}
              >
                {isCompleted ? <Check className="w-4 h-4" /> : step.number}
              </div>
              <span
                className={`mt-2 text-[11px] hidden md:block text-center whitespace-nowrap ${
                  isCurrent
                    ? 'text-[#14213D] font-extrabold'
                    : isCompleted
                    ? 'text-[#16A34A] font-bold'
                    : 'text-[#64748B] font-medium'
                }`}
              >
                {step.title}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
