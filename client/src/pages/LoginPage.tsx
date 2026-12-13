import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const authenticatedUser = await login(email.trim(), password);
      setSuccessMessage('Authenticated. Opening your workspace...');
      const target =
        authenticatedUser.role === 'hr_admin' ? '/dashboard/hr' : '/dashboard/employee';
      navigate(target, { replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to sign in';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-navy-950 px-4 py-12 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/home">
            <BrandLogo size="sm" tone="dark" />
          </Link>
          <Link
            to="/home"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>

        <Card tone="dark" padding="lg" className="border-slate-800">
          <div className="mb-6">
            <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-electric-400">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>JWT &amp; RBAC Protected</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-white">Sign in to TalentMirror</h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Your workspace role is verified securely by the server.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Work Email"
              type="email"
              tone="dark"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <Input
              label="Password"
              type="password"
              tone="dark"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
              >
                {error}
              </div>
            )}

            {successMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
            )}

            <Button type="submit" isLoading={submitting} className="w-full">
              Sign In
            </Button>
          </form>

          <div className="mt-5 space-y-2 text-center text-xs text-slate-400">
            <p>
              Registering a new organization?{' '}
              <Link to="/register" className="font-semibold text-electric-400 hover:underline">
                Create Organization Workspace
              </Link>
            </p>
            <p>
              Have an employee invitation token?{' '}
              <Link to="/accept-invite" className="font-semibold text-violet-400 hover:underline">
                Accept Invitation
              </Link>
            </p>
          </div>

          {/* Hackathon / Judge Demo Access */}
          <div className="mt-6 rounded-xl border border-electric-500/25 bg-navy-950/80 p-3.5 text-xs space-y-2.5">
            <p className="font-semibold text-electric-300">
              Demo Access (100-Employee Organization)
            </p>
            <div className="space-y-1 text-slate-300">
              <p>
                <strong>HR Admin:</strong> <code>hr@hyperscale.demo</code> / <code>DemoPass123!</code>
              </p>
              <p>
                <strong>Employee:</strong> <code>vikram.google@hyperscale.demo</code> / <code>DemoPass123!</code>
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setEmail('hr@hyperscale.demo');
                  setPassword('DemoPass123!');
                }}
                className="rounded-lg border border-electric-400/40 bg-electric-500/15 px-2.5 py-1 text-[11px] font-semibold text-electric-300 hover:bg-electric-500/25"
              >
                Fill Demo HR
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('vikram.google@hyperscale.demo');
                  setPassword('DemoPass123!');
                }}
                className="rounded-lg border border-violet-400/40 bg-violet-500/15 px-2.5 py-1 text-[11px] font-semibold text-violet-300 hover:bg-violet-500/25"
              >
                Fill Demo Employee
              </button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
