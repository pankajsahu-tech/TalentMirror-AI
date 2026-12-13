import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../ui/BrandLogo';
import { useSystemHealth } from '../../hooks/useSystemHealth';

export const Footer: React.FC = () => {
  const { data, loading, error } = useSystemHealth();

  return (
    <footer className="border-t border-slate-800/80 bg-navy-950 text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="space-y-2">
          <BrandLogo size="sm" tone="dark" />
          <p className="text-xs text-slate-500">
            AI-Powered Human Capital Intelligence Platform &middot; Phase 1 Foundation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs">
          <Link to="/" className="hover:text-white transition-colors">
            Intro Experience
          </Link>
          <Link to="/login" className="hover:text-white transition-colors">
            Sign In
          </Link>
          <Link to="/dashboard/hr" className="hover:text-white transition-colors">
            HR Workspace
          </Link>
          <Link to="/dashboard/employee" className="hover:text-white transition-colors">
            Employee Portal
          </Link>

          {/* Live Backend Status Pill */}
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-navy-900 px-3 py-1">
            <span
              className={`h-2 w-2 rounded-full ${
                loading
                  ? 'bg-amber-400 animate-pulse'
                  : error
                  ? 'bg-rose-500'
                  : data?.database.state === 'connected'
                  ? 'bg-emerald-400'
                  : 'bg-amber-400'
              }`}
              aria-hidden="true"
            />
            <span className="text-slate-300">
              {loading
                ? 'Checking API...'
                : error
                ? 'API Offline'
                : `API Online · DB ${data?.database.state ?? 'unknown'}`}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
