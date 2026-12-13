import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Menu, RefreshCw, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SystemHealthResponse } from '../../types';
import { Badge } from '../ui/Badge';
import { BrandLogo } from '../ui/BrandLogo';

export interface DashboardNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface DashboardShellProps {
  roleLabel: string;
  roleBadgeTone: 'blue' | 'violet';
  navItems: DashboardNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  health: {
    data: SystemHealthResponse | null;
    loading: boolean;
    error: string | null;
    refresh: () => void;
  };
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  roleLabel,
  roleBadgeTone,
  navItems,
  activeTab,
  onSelectTab,
  health,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, organization, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="px-2 pt-1">
          <Link to="/home" className="inline-block">
            <BrandLogo size="sm" tone="dark" />
          </Link>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={roleBadgeTone}>{roleLabel}</Badge>
          </div>
          {organization && (
            <p className="mt-2 truncate text-xs font-medium text-slate-400">
              Org: <span className="text-slate-200">{organization.name}</span>
            </p>
          )}
        </div>

        <nav className="space-y-1" aria-label={`${roleLabel} navigation`}>
          {navItems.map((item) => {
            const isActive = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-electric-600/20 text-white border border-electric-400/30'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-slate-800/80 pt-4">
        <div className="rounded-xl border border-slate-800 bg-navy-950/70 p-3 text-xs">
          <div className="flex items-center justify-between text-slate-300 font-medium">
            <span>Backend &amp; DB</span>
            <button
              type="button"
              onClick={health.refresh}
              className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              title="Refresh system health"
              aria-label="Refresh system health"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${health.loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <p className="mt-1.5 text-slate-400">
            {health.loading
              ? 'Checking connection...'
              : health.error
              ? 'API unreachable'
              : `API: OK · MongoDB: ${health.data?.database.state ?? 'unknown'}`}
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <Link
            to="/home"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Landing</span>
          </Link>
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-cyan-400 hover:bg-white/5"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay Intro</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-300 hover:bg-rose-500/10"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 bg-navy-950 text-white lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-navy-950/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-navy-950 text-white shadow-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-bold text-slate-900">
              {navItems.find((i) => i.id === activeTab)?.label ?? roleLabel}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <div className="hidden text-right sm:block">
                <p className="text-xs font-semibold text-slate-800">{user.fullName}</p>
                <p className="text-[11px] text-slate-500">{user.email}</p>
              </div>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div key={activeTab} className="animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
