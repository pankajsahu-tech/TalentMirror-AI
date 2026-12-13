import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  helperText?: string;
  tone?: 'light' | 'dark';
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  tone = 'light',
  id,
  type,
  className = '',
  ...rest
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  const inputId = id || `input-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

  const labelStyle = tone === 'dark' ? 'text-slate-200' : 'text-slate-700';
  const fieldStyle =
    tone === 'dark'
      ? 'bg-navy-950/80 border-slate-700 text-white placeholder-slate-500 focus:border-electric-400'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-electric-600';

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className={`block text-sm font-medium ${labelStyle}`}>
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type={resolvedType}
          className={`w-full rounded-xl border px-3.5 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-electric-500/25 ${
            isPassword ? 'pr-10' : ''
          } ${
            error ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20' : fieldStyle
          } ${className}`}
          aria-invalid={Boolean(error)}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className={`absolute inset-y-0 right-0 flex items-center pr-3 ${
              tone === 'dark'
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-400 hover:text-slate-700'
            }`}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && <p className="text-xs font-medium text-rose-500">{error}</p>}
      {!error && helperText && (
        <p className={`text-xs ${tone === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
          {helperText}
        </p>
      )}
    </div>
  );
};
