export interface NetworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  depth: number;
  isSkillNode: boolean;
  color: string;
  glowColor: string;
  phase: number;
}

interface SignalPulse {
  fromIndex: number;
  toIndex: number;
  progress: number;
  speed: number;
  color: string;
}

export interface NetworkState {
  width: number;
  height: number;
  particles: NetworkParticle[];
  pulses: SignalPulse[];
  mouseOffsetX: number;
  mouseOffsetY: number;
  targetOffsetX: number;
  targetOffsetY: number;
}

const NODE_PALETTE = [
  { color: 'rgba(96, 165, 250, 0.92)', glow: 'rgba(59, 130, 246, 0.45)' }, // Electric Blue
  { color: 'rgba(167, 139, 250, 0.9)', glow: 'rgba(139, 92, 246, 0.42)' }, // Violet
  { color: 'rgba(34, 211, 238, 0.92)', glow: 'rgba(6, 182, 212, 0.45)' }, // Cyan
];

function computeParticleCount(width: number): number {
  if (width < 640) return 36;
  if (width < 1024) return 58;
  return 82;
}

export function createNetworkState(width: number, height: number): NetworkState {
  const count = computeParticleCount(width);
  const particles: NetworkParticle[] = [];

  for (let i = 0; i < count; i++) {
    const depth = 0.45 + Math.random() * 0.55;
    const isSkillNode = i % 7 === 0;
    const palette = NODE_PALETTE[i % NODE_PALETTE.length];
    const baseSpeed = (isSkillNode ? 0.14 : 0.22) * depth;
    const angle = Math.random() * Math.PI * 2;

    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * baseSpeed,
      vy: Math.sin(angle) * baseSpeed,
      radius: isSkillNode ? 2.8 + depth * 1.4 : 1.2 + depth * 1.1,
      depth,
      isSkillNode,
      color: palette.color,
      glowColor: palette.glow,
      phase: Math.random() * Math.PI * 2,
    });
  }

  return {
    width,
    height,
    particles,
    pulses: [],
    mouseOffsetX: 0,
    mouseOffsetY: 0,
    targetOffsetX: 0,
    targetOffsetY: 0,
  };
}

export function resizeNetworkState(state: NetworkState, width: number, height: number): void {
  const prevWidth = state.width || 1;
  const prevHeight = state.height || 1;
  const scaleX = width / prevWidth;
  const scaleY = height / prevHeight;

  state.width = width;
  state.height = height;

  for (const p of state.particles) {
    p.x *= scaleX;
    p.y *= scaleY;
  }
}

function spawnSignalPulse(state: NetworkState, maxDistance: number): void {
  if (state.pulses.length >= 6 || state.particles.length < 2) return;

  const fromIndex = Math.floor(Math.random() * state.particles.length);
  const from = state.particles[fromIndex];

  for (let i = 0; i < state.particles.length; i++) {
    if (i === fromIndex) continue;
    const candidate = state.particles[i];
    const dx = candidate.x - from.x;
    const dy = candidate.y - from.y;
    const dist = Math.hypot(dx, dy);

    if (dist < maxDistance && dist > 35) {
      state.pulses.push({
        fromIndex,
        toIndex: i,
        progress: 0,
        speed: 0.012 + Math.random() * 0.012,
        color: Math.random() > 0.4 ? '#22d3ee' : '#a78bfa',
      });
      break;
    }
  }
}

export function stepAndRenderNetwork(
  ctx: CanvasRenderingContext2D,
  state: NetworkState,
  timeMs: number,
  animate: boolean
): void {
  const { width, height, particles } = state;
  const maxDistance = width < 640 ? 115 : 155;

  ctx.clearRect(0, 0, width, height);

  // Smooth parallax easing
  state.mouseOffsetX += (state.targetOffsetX - state.mouseOffsetX) * 0.05;
  state.mouseOffsetY += (state.targetOffsetY - state.mouseOffsetY) * 0.05;

  if (animate) {
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;

      // Wrap gently around edges to keep density uniform
      if (p.x < -20) p.x = width + 20;
      if (p.x > width + 20) p.x = -20;
      if (p.y < -20) p.y = height + 20;
      if (p.y > height + 20) p.y = -20;
    }

    if (Math.random() < 0.06) {
      spawnSignalPulse(state, maxDistance);
    }
  }

  // Draw dynamic connecting lines between nearby nodes
  ctx.lineWidth = 1;
  for (let i = 0; i < particles.length; i++) {
    const a = particles[i];
    const ax = a.x + state.mouseOffsetX * a.depth;
    const ay = a.y + state.mouseOffsetY * a.depth;

    for (let j = i + 1; j < particles.length; j++) {
      const b = particles[j];
      const bx = b.x + state.mouseOffsetX * b.depth;
      const by = b.y + state.mouseOffsetY * b.depth;

      const dx = bx - ax;
      const dy = by - ay;
      const dist = Math.hypot(dx, dy);

      if (dist < maxDistance) {
        const strength = 1 - dist / maxDistance;
        const alpha = strength * (a.isSkillNode || b.isSkillNode ? 0.28 : 0.16);
        ctx.strokeStyle = `rgba(96, 165, 250, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
      }
    }
  }

  // Draw light pulses travelling along selected connections
  if (animate) {
    for (let i = state.pulses.length - 1; i >= 0; i--) {
      const pulse = state.pulses[i];
      pulse.progress += pulse.speed;

      if (pulse.progress >= 1) {
        state.pulses.splice(i, 1);
        continue;
      }

      const from = particles[pulse.fromIndex];
      const to = particles[pulse.toIndex];
      if (!from || !to) {
        state.pulses.splice(i, 1);
        continue;
      }

      const fx = from.x + state.mouseOffsetX * from.depth;
      const fy = from.y + state.mouseOffsetY * from.depth;
      const tx = to.x + state.mouseOffsetX * to.depth;
      const ty = to.y + state.mouseOffsetY * to.depth;

      const px = fx + (tx - fx) * pulse.progress;
      const py = fy + (ty - fy) * pulse.progress;

      const gradient = ctx.createRadialGradient(px, py, 0, px, py, 9);
      gradient.addColorStop(0, pulse.color);
      gradient.addColorStop(1, 'rgba(34, 211, 238, 0)');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Draw particles and glowing skill nodes
  for (const p of particles) {
    const px = p.x + state.mouseOffsetX * p.depth;
    const py = p.y + state.mouseOffsetY * p.depth;
    const pulseScale = animate ? 0.88 + 0.18 * Math.sin(timeMs * 0.002 + p.phase) : 1;

    if (p.isSkillNode) {
      const haloRadius = p.radius * 4.2 * pulseScale;
      const halo = ctx.createRadialGradient(px, py, 0, px, py, haloRadius);
      halo.addColorStop(0, p.glowColor);
      halo.addColorStop(1, 'rgba(4, 8, 20, 0)');

      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(px, py, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, p.radius * 2.1 * pulseScale, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}
