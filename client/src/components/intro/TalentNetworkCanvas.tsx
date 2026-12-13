import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import {
  createNetworkState,
  NetworkState,
  resizeNetworkState,
  stepAndRenderNetwork,
} from './networkEngine';

export const TalentNetworkCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let state: NetworkState | null = null;

    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!state) {
        state = createNetworkState(width, height);
      } else {
        resizeNetworkState(state, width, height);
      }
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!state || reducedMotion) return;
      const normX = event.clientX / window.innerWidth - 0.5;
      const normY = event.clientY / window.innerHeight - 0.5;
      state.targetOffsetX = -normX * 26;
      state.targetOffsetY = -normY * 26;
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    if (reducedMotion) {
      if (state) {
        stepAndRenderNetwork(ctx, state, 0, false);
      }
    } else {
      const renderLoop = (timeMs: number) => {
        if (state) {
          stepAndRenderNetwork(ctx, state, timeMs, true);
        }
        animationFrameId = window.requestAnimationFrame(renderLoop);
      };
      animationFrameId = window.requestAnimationFrame(renderLoop);
    }

    return () => {
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [reducedMotion]);

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden bg-navy-950" aria-hidden="true">
      {/* Soft ambient blue, violet, and cyan gradients */}
      <div className="absolute -top-32 -left-32 h-[30rem] w-[30rem] rounded-full bg-electric-600/20 blur-[110px] animate-pulse-slow" />
      <div
        className="absolute top-1/3 -right-24 h-[28rem] w-[28rem] rounded-full bg-violet-600/20 blur-[120px] animate-pulse-slow"
        style={{ animationDelay: '2.5s' }}
      />
      <div
        className="absolute -bottom-32 left-1/3 h-[26rem] w-[26rem] rounded-full bg-cyan-500/15 blur-[115px] animate-pulse-slow"
        style={{ animationDelay: '5s' }}
      />

      {/* AI Talent Network Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle radial vignette to preserve foreground text contrast */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(4,8,20,0.22)_0%,rgba(4,8,20,0.78)_100%)]" />
    </div>
  );
};
