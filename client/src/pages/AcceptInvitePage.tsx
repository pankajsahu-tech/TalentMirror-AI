import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, UserPlus } from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';

export const AcceptInvitePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { acceptInvite } = useAuth();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!token.trim()) {
      setError('Invitation token is required.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await acceptInvite({
        token: token.trim(),
        password,
        fullName: fullName.trim() || undefined,
      });
      setSuccessMessage('Invitation accepted! Entering Employee Portal...');
      navigate('/dashboard/employee', { replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to accept invitation';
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
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Sign In</span>
          </Link>
        </div>

        <Card tone="dark" padding="lg" className="border-slate-800">
          <div className="mb-6">
            <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-400">
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Employee Invitation</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-white">Activate your account</h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Set a password to join your organization&apos;s TalentMirror AI portal.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Invitation Token"
              type="text"
              tone="dark"
              placeholder="Paste your invitation token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <Input
              label="Full Name (Optional)"
              type="text"
              tone="dark"
              placeholder="Confirm or update your name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              label="Create Password"
              type="password"
              tone="dark"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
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
              Activate Employee Account
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
