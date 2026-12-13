import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, SkipForward, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button';
import { BrandLogo } from '../ui/BrandLogo';
import { TalentNetworkCanvas } from './TalentNetworkCanvas';

export const IntroScreen: React.FC = () => {
  const navigate = useNavigate();
  const [stage, setStage] = useState<number>(0);
  const [exiting, setExiting] = useState<boolean>(false);

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setStage(1), 180),
      window.setTimeout(() => setStage(2), 550),
      window.setTimeout(() => setStage(3), 950),
      window.setTimeout(() => setStage(4), 1300),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleEnter = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      navigate('/home');
    }, 420);
  };

  return (
    <main
      className={`relative flex min-h-screen flex-col justify-between overflow-hidden bg-navy-950 px-6 py-8 text-white transition-all duration-500 ${
        exiting ? 'opacity-0 scale-[1.02]' : 'opacity-100 scale-100'
      }`}
    >
      <TalentNetworkCanvas />

      {/* Top Bar with Skip Intro */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between">
        <div
          className={`transition-all duration-700 ${
            stage >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2'
          }`}
        >
          <BrandLogo size="sm" tone="dark" />
        </div>

        <button
          type="button"
          onClick={handleEnter}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-navy-900/70 px-3.5 py-1.5 text-xs font-medium text-slate-300 backdrop-blur-md transition-colors hover:border-electric-400/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-electric-400"
        >
          <span>Skip Intro</span>
          <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </header>

      {/* Centered Hero Foreground */}
      <section className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
        {/* Brand Pill */}
        <div
          className={`mb-6 inline-flex items-center gap-2 rounded-full border border-electric-400/30 bg-navy-900/80 px-4 py-1.5 text-xs font-semibold tracking-wider text-electric-400 uppercase backdrop-blur-md transition-all duration-700 ${
            stage >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
          <span>TalentMirror AI</span>
        </div>

        {/* Main Quote */}
        <h1
          className={`font-display text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl leading-[1.12] transition-all duration-700 ${
            stage >= 2 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
          }`}
        >
          <span className="gradient-text-brand">
            &ldquo;Discover the talent that titles cannot define.&rdquo;
          </span>
        </h1>

        {/* Subtitle */}
        <p
          className={`mt-5 max-w-xl text-base text-slate-300 sm:text-lg md:text-xl transition-all duration-700 ${
            stage >= 3 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          Look beyond roles. Discover possibilities.
        </p>

        {/* Primary CTA */}
        <div
          className={`mt-10 transition-all duration-700 ${
            stage >= 4 ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95'
          }`}
        >
          <Button
            size="lg"
            onClick={handleEnter}
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            className="px-8 py-3.5 text-sm tracking-wider uppercase shadow-xl shadow-electric-500/25"
          >
            ENTER TALENTMIRROR
          </Button>
        </div>
      </section>

      {/* Optional Footer */}
      <footer
        className={`relative z-10 text-center text-xs tracking-wide text-slate-400 transition-opacity duration-700 ${
          stage >= 3 ? 'opacity-100' : 'opacity-0'
        }`}
      >
        AI-Powered Human Capital Intelligence Platform
      </footer>
    </main>
  );
};
