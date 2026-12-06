import {
  Zap,
  Droplets,
  Wind,
  Sparkles,
  Hammer,
  PaintRoller,
  ShieldAlert,
  Wrench,
  Car,
  Scissors,
  Cpu,
  Home,
} from 'lucide-react';

const CATEGORY_PRESETS = [
  {
    match: /electri|wiring|switch|fan|light|inverter/i,
    icon: Zap,
    label: 'Electrical',
    badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBg: 'bg-amber-50 text-amber-600',
    bannerBg: 'from-[#14213D] via-[#1E3A8A] to-[#2563EB]',
    softTint: 'bg-[#FFFBEB]',
    ringColor: 'ring-amber-200',
    duration: '45–90 mins',
    guidance: 'Insulated tools & digital multimeter safety verified',
  },
  {
    match: /plumb|pipe|leak|tap|bath|drain|water|tank/i,
    icon: Droplets,
    label: 'Plumbing',
    badgeBg: 'bg-blue-50 text-[#2563EB] border-blue-200',
    iconBg: 'bg-blue-50 text-[#2563EB]',
    bannerBg: 'from-[#14213D] via-[#1D4ED8] to-[#3B82F6]',
    softTint: 'bg-[#EFF6FF]',
    ringColor: 'ring-blue-200',
    duration: '45–75 mins',
    guidance: 'Leak-sealed pressure testing & cleanup included',
  },
  {
    match: /ac|air|cool|hvac|fridge|refrigerator|washing|appliance|geyser|ro|microwave/i,
    icon: Wind,
    label: 'AC & Appliances',
    badgeBg: 'bg-sky-50 text-[#14213D] border-sky-200',
    iconBg: 'bg-[#14213D]/8 text-[#14213D]',
    bannerBg: 'from-[#0F172A] via-[#14213D] to-[#2563EB]',
    softTint: 'bg-[#F0F9FF]',
    ringColor: 'ring-sky-200',
    duration: '60–120 mins',
    guidance: 'Genuine spare-part diagnostics & post-service warranty',
  },
  {
    match: /clean|deep|sofa|kitchen|sanit|housekeeping|maid/i,
    icon: Sparkles,
    label: 'Home Cleaning',
    badgeBg: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
    iconBg: 'bg-emerald-50 text-[#16A34A]',
    bannerBg: 'from-[#14213D] via-[#1E3A5F] to-[#16A34A]',
    softTint: 'bg-[#F0FDF4]',
    ringColor: 'ring-emerald-200',
    duration: '90–180 mins',
    guidance: 'Eco-safe solutions & commercial steam sanitation',
  },
  {
    match: /carpent|wood|door|furniture|lock|hinge/i,
    icon: Hammer,
    label: 'Carpentry',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
    iconBg: 'bg-amber-50 text-amber-700',
    bannerBg: 'from-[#14213D] via-[#334155] to-[#D97706]',
    softTint: 'bg-[#FFFBEB]',
    ringColor: 'ring-amber-200',
    duration: '60–120 mins',
    guidance: 'Precision joinery, hardware fitting & surface finishing',
  },
  {
    match: /paint|wall|waterproof|putty|texture/i,
    icon: PaintRoller,
    label: 'Painting',
    badgeBg: 'bg-blue-50 text-[#2563EB] border-blue-200',
    iconBg: 'bg-blue-50 text-[#2563EB]',
    bannerBg: 'from-[#14213D] via-[#2563EB] to-[#60A5FA]',
    softTint: 'bg-[#EFF6FF]',
    ringColor: 'ring-blue-200',
    duration: 'Half / Full Day',
    guidance: 'Drop-cloth masking, putty prep & washable coat finish',
  },
  {
    match: /pest|termite|cockroach|mosquito/i,
    icon: ShieldAlert,
    label: 'Pest Control',
    badgeBg: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
    iconBg: 'bg-emerald-50 text-[#16A34A]',
    bannerBg: 'from-[#14213D] via-[#0F766E] to-[#16A34A]',
    softTint: 'bg-[#ECFDF5]',
    ringColor: 'ring-emerald-200',
    duration: '45–90 mins',
    guidance: 'Odorless WHO-approved gel & targeted barrier spray',
  },
  {
    match: /car|bike|auto|tyre|battery|detailing|wash/i,
    icon: Car,
    label: 'Auto Care',
    badgeBg: 'bg-slate-100 text-[#14213D] border-slate-200',
    iconBg: 'bg-[#14213D]/10 text-[#14213D]',
    bannerBg: 'from-[#0F172A] via-[#14213D] to-[#2563EB]',
    softTint: 'bg-slate-50',
    ringColor: 'ring-slate-200',
    duration: '45–90 mins',
    guidance: 'Doorstep mechanical & foam detailing support',
  },
  {
    match: /salon|hair|groom|beauty|spa|massage/i,
    icon: Scissors,
    label: 'Grooming & Care',
    badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBg: 'bg-amber-50 text-amber-600',
    bannerBg: 'from-[#14213D] via-[#1E293B] to-[#F59E0B]',
    softTint: 'bg-[#FFFBEB]',
    ringColor: 'ring-amber-200',
    duration: '45–90 mins',
    guidance: 'Single-use sterile kits & sanitized home setup',
  },
  {
    match: /cctv|smart|wifi|computer|laptop|network|tech/i,
    icon: Cpu,
    label: 'Smart Home & IT',
    badgeBg: 'bg-blue-50 text-[#2563EB] border-blue-200',
    iconBg: 'bg-blue-50 text-[#2563EB]',
    bannerBg: 'from-[#14213D] via-[#1D4ED8] to-[#2563EB]',
    softTint: 'bg-[#EFF6FF]',
    ringColor: 'ring-blue-200',
    duration: '60–90 mins',
    guidance: 'Certified smart-device configuration & cable dressing',
  },
];

const DEFAULT_PRESET = {
  icon: Wrench,
  label: 'Home Service',
  badgeBg: 'bg-slate-100 text-[#14213D] border-slate-200',
  iconBg: 'bg-[#14213D]/8 text-[#14213D]',
  bannerBg: 'from-[#14213D] via-[#1E293B] to-[#2563EB]',
  softTint: 'bg-[#F8FAFC]',
  ringColor: 'ring-slate-200',
  duration: '45–90 mins',
  guidance: 'Verified specialist with 30-day workmanship guarantee',
};

export function getServiceVisual(serviceOrCategoryName = '', categoryName = '') {
  const combined = `${serviceOrCategoryName || ''} ${categoryName || ''}`.trim();
  const matched = CATEGORY_PRESETS.find((preset) => preset.match.test(combined));
  return matched || DEFAULT_PRESET;
}

export const PRICING_MODEL_META = {
  FIXED: {
    label: 'Fixed Fare',
    hint: 'Transparent flat service rate upfront',
    badge: 'bg-blue-50 text-[#2563EB] border-blue-200',
  },
  OPTIONS: {
    label: 'Selectable Options',
    hint: 'Pick task variants for exact pricing',
    badge: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  },
  PER_UNIT: {
    label: 'Per Unit / Area',
    hint: 'Calculated by count or square footage',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  HOURLY: {
    label: 'Hourly Rate',
    hint: 'Flexible time-based specialist support',
    badge: 'bg-slate-100 text-[#14213D] border-slate-200',
  },
  PACKAGE: {
    label: 'Service Package',
    hint: 'Bundled tiers with best value savings',
    badge: 'bg-blue-50 text-[#14213D] border-blue-200',
  },
  QUOTATION: {
    label: 'Custom Quote',
    hint: 'Provider inspects scope & quotes before work',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

export function getPricingModelMeta(model) {
  return PRICING_MODEL_META[String(model || 'FIXED').toUpperCase()] || PRICING_MODEL_META.FIXED;
}

export const QUICK_HOME_ICON = Home;
