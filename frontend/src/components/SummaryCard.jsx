import { TooltipInfo } from './TooltipInfo';

export function SummaryCard({ title, value, subtitle, icon: Icon, tooltip, accent = 'indigo' }) {
  const accentStyles = {
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    rose: 'bg-rose-50 text-rose-600 border-rose-100',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-sm font-medium text-slate-600">
            <span>{title}</span>
            {tooltip && <TooltipInfo text={tooltip} />}
          </div>
          <p className="text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${accentStyles[accent] || accentStyles.indigo}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {subtitle && <p className="mt-2 text-xs text-slate-500">{subtitle}</p>}
    </div>
  );
}
