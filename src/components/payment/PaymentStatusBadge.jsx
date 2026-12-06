import React from 'react';
import { CheckCircle2, Clock, XCircle, RefreshCw, AlertCircle } from 'lucide-react';

export default function PaymentStatusBadge({ status }) {
  const normalizedStatus = (status || 'PENDING').toUpperCase();

  const statusConfig = {
    SUCCESS: {
      label: 'Paid',
      bg: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
      icon: CheckCircle2,
      dot: 'bg-[#16A34A]',
    },
    PAID: {
      label: 'Paid',
      bg: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
      icon: CheckCircle2,
      dot: 'bg-[#16A34A]',
    },
    DIRECT: {
      label: 'Pay Provider Directly',
      bg: 'bg-blue-50 text-[#2563EB] border-blue-200',
      icon: AlertCircle,
      dot: 'bg-[#2563EB]',
    },
    PENDING: {
      label: 'Payment Pending',
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: Clock,
      dot: 'bg-[#F59E0B]',
    },
    CREATED: {
      label: 'Order Created',
      bg: 'bg-blue-50 text-[#2563EB] border-blue-200',
      icon: Clock,
      dot: 'bg-[#2563EB]',
    },
    FAILED: {
      label: 'Payment Failed',
      bg: 'bg-red-50 text-[#DC2626] border-red-200',
      icon: XCircle,
      dot: 'bg-[#DC2626]',
    },
    REFUNDED: {
      label: 'Refunded',
      bg: 'bg-slate-100 text-[#14213D] border-slate-300',
      icon: RefreshCw,
      dot: 'bg-[#14213D]',
    },
    REFUND_PENDING: {
      label: 'Refund Processing',
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: AlertCircle,
      dot: 'bg-[#F59E0B]',
    },
  };

  const config = statusConfig[normalizedStatus] || statusConfig.PENDING;
  const Icon = config.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${config.bg}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      <Icon className="w-3.5 h-3.5" />
      <span>{config.label}</span>
    </span>
  );
}
