import { CheckCircle2, XCircle } from 'lucide-react';

export function StatusBadge({ allowed, size = 'sm' }) {
  const sizeClasses =
    size === 'lg'
      ? 'px-3 py-1 text-xs font-semibold gap-1.5'
      : 'px-2 py-0.5 text-xs font-medium gap-1';

  if (allowed) {
    return (
      <span
        className={`inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 ${sizeClasses}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        ALLOWED
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border border-rose-200 bg-rose-50 text-rose-700 ${sizeClasses}`}
    >
      <XCircle className="h-3.5 w-3.5 shrink-0" />
      BLOCKED
    </span>
  );
}
