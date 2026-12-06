import React from 'react';

export function CardSkeleton({ count = 1, className = '' }) {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className={`bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 ${className}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="w-11 h-11 rounded-xl skeleton-shimmer shrink-0" />
            <div className="w-20 h-5 rounded-full skeleton-shimmer" />
          </div>
          <div className="space-y-2">
            <div className="h-4 rounded-lg skeleton-shimmer w-3/4" />
            <div className="h-3 rounded-lg skeleton-shimmer w-full" />
            <div className="h-3 rounded-lg skeleton-shimmer w-2/3" />
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <div className="h-5 rounded-lg skeleton-shimmer w-20" />
            <div className="h-8 rounded-xl skeleton-shimmer w-24" />
          </div>
        </div>
      ))}
    </>
  );
}

export function TableRowSkeleton({ cols = 5, rows = 5 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <tr key={rowIdx} className="border-b border-slate-100">
          {Array.from({ length: cols }).map((__, colIdx) => (
            <td key={colIdx} className="p-4">
              <div className="h-4 rounded-lg skeleton-shimmer w-full" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
