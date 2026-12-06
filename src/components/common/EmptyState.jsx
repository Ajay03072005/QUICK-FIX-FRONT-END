import React from 'react';
import { PackageSearch } from 'lucide-react';

export default function EmptyState({
  icon: Icon = PackageSearch,
  title = 'No items found',
  description = 'There are no records to display right now.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-10 sm:p-12 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)] animate-fadeIn">
      <div className="w-14 h-14 bg-[#14213D]/6 border border-slate-200/70 rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#2563EB]">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] mb-1.5">{title}</h3>
      <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto leading-relaxed mb-6">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold rounded-xl shadow-sm transition active:scale-[0.98] text-xs sm:text-sm"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
