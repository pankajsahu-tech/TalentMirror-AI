import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'light';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', tone = 'dark' }) => {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';
  const textColor = tone === 'dark' ? 'text-white' : 'text-slate-900';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-electric-500 via-electric-600 to-violet-600 p-1.5 shadow-lg shadow-electric-500/25`}
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-full w-full text-white" aria-hidden="true">
          <circle cx="7" cy="7" r="2.2" fill="currentColor" />
          <circle cx="17" cy="7" r="2.2" fill="currentColor" opacity="0.85" />
          <circle cx="12" cy="17.5" r="2.4" fill="#22D3EE" />
          <path
            d="M8.8 8.3L15.2 8.3M8.2 8.9L11.2 15.3M15.8 8.9L12.8 15.3"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.9"
          />
        </svg>
      </div>
      <span className={`font-display font-bold tracking-tight ${textSize} ${textColor}`}>
        TalentMirror <span className="text-electric-400">AI</span>
      </span>
    </div>
  );
};
