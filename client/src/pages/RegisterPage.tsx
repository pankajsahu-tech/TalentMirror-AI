import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, CheckCircle2 } from 'lucide-react';
import { BrandLogo } from '../components/ui/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { registerOrganization } = useAuth();

  const [organizationName, setOrganizationName] = useState('');
  const [industry, setIndustry] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (organizationName.trim().length < 2) {
      setError('Organization name must be at least 2 characters.');
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await registerOrganization({
        organizationName: organizationName.trim(),
        industry: industry.trim() || undefined,
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });
      setSuccessMessage('Organization created! Redirecting to HR/Admin Workspace...');
      navigate('/dashboard/hr', { replace: true });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed';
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
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Organization Onboarding</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-white">Create your organization</h1>
            <p className="mt-1.5 text-sm text-slate-400">
              The first user registering an organization becomes its <strong className="text-slate-200">HR / Admin</strong>.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Organization Name"
              type="text"
              tone="dark"
              placeholder="Acme Technologies"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
            />
            <Input
              label="Industry (Optional)"
              type="text"
              tone="dark"
              placeholder="Enterprise Software"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
            />
            <Input
              label="Your Full Name"
              type="text"
              tone="dark"
              placeholder="Alex Morgan"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
            />
            <Input
              label="Work Email"
              type="email"
              tone="dark"
              placeholder="alex@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <Input
              label="Password"
              type="password"
              tone="dark"
              placeholder="Minimum 8 characters"
              helperText="Hashed securely with bcrypt."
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
              Create Organization &amp; HR Admin Account
            </Button>
          </form>

          <div className="mt-5 space-y-2 text-center text-xs text-slate-400">
            <p>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-electric-400 hover:underline">
                Sign in
              </Link>
            </p>
            <p>
              Invited as an employee?{' '}
              <Link to="/accept-invite" className="font-semibold text-violet-400 hover:underline">
                Accept your invitation
              </Link>
            </p>
          </div>

          <div className="mt-5 rounded-xl border border-electric-500/25 bg-navy-950/80 p-3 text-xs text-slate-300 space-y-1">
            <p className="font-semibold text-electric-300">
              Exploring the 100-Employee Demo?
            </p>
            <p>
              Skip signup and{' '}
              <Link to="/login" className="font-semibold text-electric-400 hover:underline">
                Sign In
              </Link>{' '}
              with <code>hr@hyperscale.demo</code> / <code>DemoPass123!</code>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};
