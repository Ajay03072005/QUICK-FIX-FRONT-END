import React from 'react';
import { X } from 'lucide-react';

export function Card({ children, className = '', hover = false, padding = 'p-6' }) {
  return (
    <div
      className={`bg-white border border-slate-200/90 rounded-2xl shadow-[0_1px_2px_rgba(15,23,42,0.04),0_4px_12px_rgba(20,33,61,0.03)] ${
        hover ? 'qf-card-hover' : ''
      } ${padding} ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'navy',
  trend,
  onClick,
  className = '',
}) {
  const accentMap = {
    navy: 'bg-[#14213D]/8 text-[#14213D]',
    blue: 'bg-[#2563EB]/10 text-[#2563EB]',
    amber: 'bg-[#F59E0B]/12 text-[#B45309]',
    green: 'bg-[#16A34A]/10 text-[#16A34A]',
    red: 'bg-[#DC2626]/10 text-[#DC2626]',
  };

  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left w-full bg-white border border-slate-200/90 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition ${
        onClick ? 'hover:border-[#2563EB]/40 hover:shadow-md active:scale-[0.99]' : ''
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">{label}</p>
          <p className="text-2xl font-extrabold text-[#0F172A] tabular-nums truncate">{value}</p>
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentMap[accent] || accentMap.navy}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {(hint || trend) && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
          <span className="text-[#64748B] truncate">{hint}</span>
          {trend && <span className="font-bold text-[#16A34A] shrink-0">{trend}</span>}
        </div>
      )}
    </Comp>
  );
}

export function SectionHeader({ badge, title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="space-y-1">
        {badge && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#2563EB]/10 text-[#2563EB]">
            {badge}
          </span>
        )}
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight">{title}</h2>
        {subtitle && <p className="text-xs sm:text-sm text-[#64748B] max-w-2xl">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, maxWidth = 'max-w-lg', children }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div
        className={`bg-white border border-slate-200 rounded-2xl ${maxWidth} w-full shadow-2xl animate-modal-in overflow-hidden my-auto`}
      >
        {(title || onClose) && (
          <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-100">
            <div>
              {title && <h3 className="text-base font-extrabold text-[#0F172A]">{title}</h3>}
              {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
