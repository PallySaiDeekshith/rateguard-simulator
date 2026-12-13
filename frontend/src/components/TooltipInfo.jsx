import { useState } from 'react';
import { HelpCircle } from 'lucide-react';

export function TooltipInfo({ text }) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="text-slate-400 hover:text-indigo-600 focus:outline-none"
        aria-label="More information"
      >
        <HelpCircle className="h-4 w-4" />
      </button>
      {open && (
        <span className="absolute bottom-full left-1/2 z-30 mb-2 w-60 -translate-x-1/2 rounded-lg border border-slate-200 bg-slate-900 px-3 py-2 text-xs font-normal leading-relaxed text-white shadow-lg">
          {text}
        </span>
      )}
    </span>
  );
}
