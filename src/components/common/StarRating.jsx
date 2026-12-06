import React from 'react';
import { Star } from 'lucide-react';

export default function StarRating({ rating = 4.8, reviewCount = null, size = 'sm' }) {
  const numericRating = Number.isFinite(Number(rating)) ? Number(rating) : 4.8;
  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5 text-[#F59E0B]">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconSizes[size] || iconSizes.sm} ${
              star <= Math.floor(numericRating)
                ? 'fill-[#F59E0B] text-[#F59E0B]'
                : star - 0.5 <= numericRating
                ? 'fill-amber-200 text-[#F59E0B]'
                : 'text-slate-300'
            }`}
          />
        ))}
      </div>
      <span className="text-xs font-bold text-[#0F172A] tabular-nums">{numericRating.toFixed(1)}</span>
      {reviewCount !== null && (
        <span className="text-xs text-[#64748B] font-medium tabular-nums">({reviewCount})</span>
      )}
    </div>
  );
}
