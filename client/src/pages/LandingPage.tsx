import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  Compass,
  Layers,
  Network,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useSystemHealth } from '../hooks/useSystemHealth';

const FEATURES = [
  {
    icon: Network,
    title: 'Dynamic Skill Graph',
    description:
      'Map transferable capabilities across projects, deliverables, and domains rather than static job titles.',
    accent: 'text-electric-500 bg-electric-500/10',
  },
  {
    icon: BrainCircuit,
    title: 'Gemini AI Synthesis',
    description:
      'Transform unstructured work history and project outcomes into structured competency intelligence.',
    accent: 'text-violet-500 bg-violet-500/10',
  },
  {
    icon: Compass,
    title: 'Internal Mobility Radar',
    description:
      'Surface high-potential internal candidates for emerging initiatives before opening external requisitions.',
    accent: 'text-cyan-500 bg-cyan-500/10',
  },
  {
    icon: Users,
    title: 'Dual Role Workspaces',
    description:
      'Dedicated intelligence views for HR/Admin leaders and individual employees charting their growth.',
    accent: 'text-electric-500 bg-electric-500/10',
  },
  {
    icon: ShieldCheck,
    title: 'Bias-Aware Calibration',
    description:
      'Evaluate talent on verified skill adjacency and measurable impact rather than pedigree or title.',
    accent: 'text-violet-500 bg-violet-500/10',
  },
  {
    icon: Layers,
    title: 'Enterprise Architecture',
    description:
      'Modular React, Express, and MongoDB foundation engineered for secure, auditable workforce workflows.',
    accent: 'text-cyan-500 bg-cyan-500/10',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Capture Real Workforce Signals',
    description:
      'Employees and HR teams connect real project history, competencies, and career aspirations in a unified workspace.',
  },
  {
    step: '02',
    title: 'Synthesize Hidden Skill Connections',
    description:
      'Our AI intelligence layer analyzes adjacent skills, cross-functional strengths, and readiness for new challenges.',
  },
  {
    step: '03',
    title: 'Match People to Possibilities',
    description:
      'Leaders discover overlooked internal talent and employees receive personalized growth and mobility pathways.',
  },
];

export const LandingPage: React.FC = () => {
  const location = useLocation();
  const { data: healthData, loading: healthLoading, error: healthError } = useSystemHealth();

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [location.hash]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      {/* Hero / Product Overview */}
      <section
        id="overview"
        className="relative overflow-hidden bg-navy-950 px-4 py-20 text-white sm:px-6 lg:px-8 lg:py-28"
      >
        <div className="pointer-events-none absolute -top-24 right-1/4 h-80 w-80 rounded-full bg-electric-600/20 blur-[110px]" />
        <div className="pointer-events-none absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-violet-600/20 blur-[110px]" />

        <div className="relative mx-auto max-w-6xl">
          <div className="mx-auto max-w-3xl text-center">
            <Badge tone="blue" className="mb-6">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              <span>Human Capital Intelligence Platform</span>
            </Badge>

            <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1]">
              Discover the talent that{' '}
              <span className="gradient-text-brand">titles cannot define.</span>
            </h1>

            <p className="mt-6 text-lg text-slate-300 sm:text-xl leading-relaxed">
              TalentMirror AI empowers enterprises to look beyond static job descriptions, uncover
              hidden workforce capabilities, and connect people to high-impact opportunities.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link to="/register">
                <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}>
                  Create Workspace
                </Button>
              </Link>
              <Link to="/dashboard/hr">
                <Button variant="secondary" size="lg">
                  Explore HR Workspace
                </Button>
              </Link>
              <Link to="/dashboard/employee">
                <Button variant="ghost" size="lg" className="border border-slate-700/80">
                  Employee Portal
                </Button>
              </Link>
            </div>

            {/* Live System Readiness Strip */}
            <div className="mt-12 inline-flex flex-wrap items-center justify-center gap-4 rounded-2xl border border-slate-800 bg-navy-900/80 px-5 py-3 text-xs text-slate-300">
              <span className="font-semibold text-white">Platform Status:</span>
              {healthLoading ? (
                <span className="text-amber-400">Connecting to Express API...</span>
              ) : healthError ? (
                <span className="text-rose-400">API offline ({healthError})</span>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5 text-emerald-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    API Online (Phase {healthData?.phase})
                  </span>
                  <span className="text-slate-600">|</span>
                  <span
                    className={
                      healthData?.database.state === 'connected'
                        ? 'text-emerald-400'
                        : 'text-amber-400'
                    }
                  >
                    MongoDB: {healthData?.database.state}
                  </span>
                  <span className="text-slate-600">|</span>
                  <span className="text-slate-400">
                    Gemini Engine: {healthData?.aiEngine.configured ? 'Configured' : 'Standby (Phase 2+)'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-electric-600">
            Platform Capabilities
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Built for modern workforce intelligence
          </h2>
          <p className="mt-4 text-base text-slate-600">
            Every module is structured for clarity, auditability, and real organizational scale.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title} tone="light" padding="lg" className="hover:border-electric-400/50">
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${feature.accent}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-violet-600">
              How It Works
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              From raw signals to actionable talent clarity
            </h2>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200 bg-slate-50/70 p-7"
              >
                <span className="font-display text-3xl font-extrabold text-electric-600/25">
                  {item.step}
                </span>
                <h3 className="mt-3 font-display text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 flex flex-col items-center justify-between gap-6 rounded-2xl bg-navy-900 p-8 text-white sm:flex-row">
            <div>
              <h3 className="font-display text-xl font-bold">Ready to preview the workspaces?</h3>
              <p className="mt-1 text-sm text-slate-300">
                Inspect both the HR/Admin Intelligence Workspace and the Employee Portal shells.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/login">
                <Button variant="primary">Sign In to Workspace</Button>
              </Link>
              <Link to="/register">
                <Button variant="secondary">Create Account</Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};
