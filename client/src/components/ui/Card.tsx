import React from 'react';

type CardTone = 'light' | 'dark' | 'glass';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const TONE_CLASSES: Record<CardTone, string> = {
  light: 'bg-white border border-slate-200/90 text-slate-900 shadow-sm',
  dark: 'bg-navy-900/90 border border-slate-800/80 text-slate-100 shadow-xl',
  glass: 'glass-surface text-slate-100 shadow-2xl',
};

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

export const Card: React.FC<CardProps> = ({
  tone = 'light',
  padding = 'md',
  className = '',
  children,
  ...rest
}) => {
  return (
    <div
      className={`rounded-2xl transition-colors duration-200 ${TONE_CLASSES[tone]} ${PADDING_CLASSES[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};
