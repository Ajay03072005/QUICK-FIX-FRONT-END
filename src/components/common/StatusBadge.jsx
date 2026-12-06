import React from 'react';
import {
  Clock,
  CheckCircle2,
  Navigation,
  Wrench,
  XCircle,
  AlertCircle,
  MapPin,
} from 'lucide-react';

export default function StatusBadge({ status }) {
  const normalizedStatus = (status || 'PENDING').toUpperCase();

  const statusConfig = {
    WAITING_FOR_PROVIDER: {
      label: 'Awaiting Provider',
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-[#F59E0B]',
      Icon: Clock,
    },
    WAITING_ACCEPTANCE: {
      label: 'Awaiting Provider',
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-[#F59E0B]',
      Icon: Clock,
    },
    PENDING: {
      label: 'Pending',
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-[#F59E0B]',
      Icon: Clock,
    },
    BOOKING_CREATED: {
      label: 'Request Sent',
      bg: 'bg-blue-50 text-[#2563EB] border-blue-200',
      dot: 'bg-[#2563EB]',
      Icon: Clock,
    },
    PROVIDER_ACCEPTED: {
      label: 'Confirmed',
      bg: 'bg-blue-50 text-[#2563EB] border-blue-200',
      dot: 'bg-[#2563EB]',
      Icon: CheckCircle2,
    },
    CONFIRMED: {
      label: 'Booking Confirmed',
      bg: 'bg-blue-50 text-[#2563EB] border-blue-200',
      dot: 'bg-[#2563EB]',
      Icon: CheckCircle2,
    },
    PROVIDER_EN_ROUTE: {
      label: 'On the Way',
      bg: 'bg-[#14213D]/10 text-[#14213D] border-[#14213D]/25',
      dot: 'bg-[#2563EB]',
      Icon: Navigation,
    },
    PROVIDER_NEARBY: {
      label: 'Provider Nearby',
      bg: 'bg-amber-50 text-amber-900 border-amber-300',
      dot: 'bg-[#F59E0B]',
      Icon: MapPin,
    },
    PROVIDER_ARRIVED: {
      label: 'Provider Arrived',
      bg: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
      dot: 'bg-[#16A34A]',
      Icon: CheckCircle2,
    },
    IN_PROGRESS: {
      label: 'Service Started',
      bg: 'bg-blue-50 text-[#14213D] border-blue-300',
      dot: 'bg-[#2563EB]',
      Icon: Wrench,
    },
    COMPLETED: {
      label: 'Service Completed',
      bg: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
      dot: 'bg-[#16A34A]',
      Icon: CheckCircle2,
    },
    PAID: {
      label: 'Paid',
      bg: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
      dot: 'bg-[#16A34A]',
      Icon: CheckCircle2,
    },
    REJECTED: {
      label: 'Declined',
      bg: 'bg-red-50 text-[#DC2626] border-red-200',
      dot: 'bg-[#DC2626]',
      Icon: XCircle,
    },
    PROVIDER_REJECTED: {
      label: 'Declined',
      bg: 'bg-red-50 text-[#DC2626] border-red-200',
      dot: 'bg-[#DC2626]',
      Icon: XCircle,
    },
    CANCELLED: {
      label: 'Cancelled',
      bg: 'bg-slate-100 text-[#64748B] border-slate-200',
      dot: 'bg-[#64748B]',
      Icon: XCircle,
    },
    CUSTOMER_CANCELLED: {
      label: 'Cancelled',
      bg: 'bg-slate-100 text-[#64748B] border-slate-200',
      dot: 'bg-[#64748B]',
      Icon: XCircle,
    },
    PROVIDER_CANCELLED: {
      label: 'Cancelled by Pro',
      bg: 'bg-red-50 text-[#DC2626] border-red-200',
      dot: 'bg-[#DC2626]',
      Icon: XCircle,
    },
    APPROVED: {
      label: 'Approved',
      bg: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
      dot: 'bg-[#16A34A]',
      Icon: CheckCircle2,
    },
    AVAILABLE: {
      label: 'Available',
      bg: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
      dot: 'bg-[#16A34A]',
      Icon: CheckCircle2,
    },
    BUSY: {
      label: 'Busy',
      bg: 'bg-amber-50 text-amber-800 border-amber-200',
      dot: 'bg-[#F59E0B]',
      Icon: AlertCircle,
    },
    OFFLINE: {
      label: 'Offline',
      bg: 'bg-slate-100 text-[#64748B] border-slate-200',
      dot: 'bg-[#64748B]',
      Icon: Clock,
    },
  };

  const config = statusConfig[normalizedStatus] || {
    label: status || 'Pending',
    bg: 'bg-slate-100 text-[#64748B] border-slate-200',
    dot: 'bg-[#64748B]',
    Icon: AlertCircle,
  };

  const Icon = config.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap ${config.bg}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      <Icon className="w-3 h-3 shrink-0" />
      <span>{config.label}</span>
    </span>
  );
}
