import React from 'react';

type BadgeTone = 'blue' | 'violet' | 'emerald' | 'amber' | 'rose' | 'slate';

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const TONE_MAP: Record<BadgeTone, string> = {
  blue: 'bg-electric-500/15 text-electric-400 border-electric-400/25',
  violet: 'bg-violet-500/15 text-violet-400 border-violet-400/25',
  emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/25',
  amber: 'bg-amber-500/15 text-amber-400 border-amber-400/25',
  rose: 'bg-rose-500/15 text-rose-400 border-rose-400/25',
  slate: 'bg-slate-500/15 text-slate-300 border-slate-400/25',
};

export const Badge: React.FC<BadgeProps> = ({ tone = 'blue', children, className = '' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
};
