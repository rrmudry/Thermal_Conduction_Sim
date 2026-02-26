import React, { useEffect, useRef } from 'react';

export interface Particle {
  id: number;
  type: 'metal' | 'ice';
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseX: number;
  baseY: number;
  radius: number;
  mass: number;
  isMelted: boolean;
  next: Particle | null;
}

interface Props {
  key?: React.Key;
  initialTemp: number;
  speed: number;
  isPaused: boolean;
  metalOffset: number;
  onStatsUpdate: (stat: { time: number; metalKE: number; iceKE: number }) => void;
}

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;
const PARTICLE_RADIUS = 5;
const SPACING = 12;
const ROWS = 20;
const COLS = 15;
const CELL_SIZE = 12;

export default function SimulationCanvas({ initialTemp, speed, isPaused, metalOffset, onStatsUpdate }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const accumRef = useRef<number>(0);
  const initialTotalKERef = useRef<number>(0);
  const prevMetalOffset = useRef(0);

  // Initialize particles
  useEffect(() => {
    const particles: Particle[] = [];
    let id = 0;
    const speedScale = 0.08;

    const startX = (CANVAS_WIDTH - (COLS * 2 * SPACING)) / 2;
    const startY = (CANVAS_HEIGHT - (ROWS * SPACING)) / 2;

    let totalKE = 0;

    // Metal
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const x = startX + col * SPACING;
        const y = startY + row * SPACING;
        const vx = (Math.random() - 0.5) * initialTemp * speedScale;
        const vy = (Math.random() - 0.5) * initialTemp * speedScale;
        totalKE += vx * vx + vy * vy;
        particles.push({
          id: id++,
          type: 'metal',
          x, y, baseX: x, baseY: y,
          vx, vy,
          radius: PARTICLE_RADIUS,
          mass: 1,
          isMelted: false,
          next: null
        });
      }
    }

    // Ice
    const iceStartX = startX + COLS * SPACING;
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const x = iceStartX + col * SPACING;
        const y = startY + row * SPACING;
        const vx = (Math.random() - 0.5) * 2 * speedScale; // very low initial temp
        const vy = (Math.random() - 0.5) * 2 * speedScale;
        totalKE += vx * vx + vy * vy;
        particles.push({
          id: id++,
          type: 'ice',
          x, y, baseX: x, baseY: y,
          vx, vy,
          radius: PARTICLE_RADIUS,
          mass: 1,
          isMelted: false,
          next: null
        });
      }
    }

    particlesRef.current = particles;
    initialTotalKERef.current = totalKE;
    timeRef.current = 0;
    frameCountRef.current = 0;
    accumRef.current = 0;
    prevMetalOffset.current = 0; // Reset offset tracker on re-init
  }, [initialTemp]);

  // Handle metal movement
  useEffect(() => {
    const delta = metalOffset - prevMetalOffset.current;
    if (delta !== 0) {
      const particles = particlesRef.current;
      for (let i = 0; i < particles.length; i++) {
        if (particles[i].type === 'metal') {
          particles[i].x += delta;
          particles[i].baseX += delta;
        }
      }
      prevMetalOffset.current = metalOffset;
    }
  }, [metalOffset]);

  // Physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gridCols = Math.ceil(CANVAS_WIDTH / CELL_SIZE);
    const gridRows = Math.ceil(CANVAS_HEIGHT / CELL_SIZE);
    const grid = new Array(gridCols * gridRows).fill(null);

    const updatePhysics = () => {
      const particles = particlesRef.current;
      const meltThreshold = 1.5;
      const gravity = 0.02;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (p.isMelted) {
          p.vy += gravity;
        }

        p.x += p.vx;
        p.y += p.vy;

        if (!p.isMelted) {
          const maxDist = 2.5;
          const dx = p.x - p.baseX;
          const dy = p.y - p.baseY;
          const distSq = dx * dx + dy * dy;
          if (distSq > maxDist * maxDist) {
            const dist = Math.sqrt(distSq);
            p.x = p.baseX + (dx / dist) * maxDist;
            const nx = dx / dist;
            const ny = dy / dist;
            const dot = p.vx * nx + p.vy * ny;
            if (dot > 0) {
              p.vx -= 2 * dot * nx;
              p.vy -= 2 * dot * ny;
            }
          }
        }
        
        // Check for melting
        if (p.type === 'ice' && !p.isMelted) {
          const ke = p.vx * p.vx + p.vy * p.vy;
          if (ke > meltThreshold) {
            p.isMelted = true;
          }
        }

        if (p.x < p.radius) { p.x = p.radius; p.vx *= -1; }
        if (p.x > CANVAS_WIDTH - p.radius) { p.x = CANVAS_WIDTH - p.radius; p.vx *= -1; }
        if (p.y < p.radius) { p.y = p.radius; p.vy *= -1; }
        if (p.y > CANVAS_HEIGHT - p.radius) { p.y = CANVAS_HEIGHT - p.radius; p.vy *= -0.4; p.vx *= 0.95; }
      }

      grid.fill(null);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const cx = Math.floor(p.x / CELL_SIZE);
        const cy = Math.floor(p.y / CELL_SIZE);
        if (cx >= 0 && cx < gridCols && cy >= 0 && cy < gridRows) {
          const idx = cx + cy * gridCols;
          p.next = grid[idx];
          grid[idx] = p;
        }
      }

      for (let cx = 0; cx < gridCols; cx++) {
        for (let cy = 0; cy < gridRows; cy++) {
          const idx = cx + cy * gridCols;
          let p1 = grid[idx];
          while (p1) {
            for (let nx = Math.max(0, cx - 1); nx <= Math.min(gridCols - 1, cx + 1); nx++) {
              for (let ny = Math.max(0, cy - 1); ny <= Math.min(gridRows - 1, cy + 1); ny++) {
                const nIdx = nx + ny * gridCols;
                let p2 = grid[nIdx];
                while (p2) {
                  if (p1.id < p2.id) {
                    const dx = p2.x - p1.x;
                    const dy = p2.y - p1.y;
                    const distSq = dx * dx + dy * dy;
                    const minDist = p1.radius + p2.radius;

                    if (distSq < minDist * minDist && distSq > 0) {
                      const dist = Math.sqrt(distSq);
                      const nx_dir = dx / dist;
                      const ny_dir = dy / dist;

                      const overlap = minDist - dist;
                      let p1Move = 0.5;
                      let p2Move = 0.5;
                      
                      if (!p1.isMelted && !p2.isMelted) {
                        p1Move = 0;
                        p2Move = 0;
                      } else if (!p1.isMelted && p2.isMelted) {
                        p1Move = 0;
                        p2Move = 1;
                      } else if (p1.isMelted && !p2.isMelted) {
                        p1Move = 1;
                        p2Move = 0;
                      }

                      p1.x -= nx_dir * overlap * p1Move;
                      p1.y -= ny_dir * overlap * p1Move;
                      p2.x += nx_dir * overlap * p2Move;
                      p2.y += ny_dir * overlap * p2Move;

                      const dvx = p2.vx - p1.vx;
                      const dvy = p2.vy - p1.vy;
                      const velAlongNormal = dvx * nx_dir + dvy * ny_dir;

                      if (velAlongNormal < 0) {
                        // Elastic collision (e = 1)
                        const e = 1;
                        const j = -(1 + e) * velAlongNormal / 2; // Assuming equal mass
                        const ix = j * nx_dir;
                        const iy = j * ny_dir;
                        
                        // Only transfer momentum if they are moving towards each other
                        p1.vx -= ix;
                        p1.vy -= iy;
                        p2.vx += ix;
                        p2.vy += iy;
                      }
                    }
                  }
                  p2 = p2.next;
                }
              }
            }
            p1 = p1.next;
          }
        }
      }
    };

    const getParticleColor = (p: Particle) => {
      const ke = p.vx * p.vx + p.vy * p.vy;
      const normalized = Math.min(ke / 2.5, 1);
      
      if (p.type === 'metal') {
        // Golden hue palette
        // Low energy: Dark Goldenrod (184, 134, 11)
        // Mid energy: Gold (255, 215, 0)
        // High energy: White (255, 255, 255)
        if (normalized < 0.5) {
          const t = normalized * 2;
          const r = Math.floor(184 + (255 - 184) * t);
          const g = Math.floor(134 + (215 - 134) * t);
          const b = Math.floor(11 + (0 - 11) * t);
          return `rgb(${r}, ${g}, ${b})`;
        } else {
          const t = (normalized - 0.5) * 2;
          const r = 255;
          const g = Math.floor(215 + (255 - 215) * t);
          const b = Math.floor(0 + (255 - 0) * t);
          return `rgb(${r}, ${g}, ${b})`;
        }
      } else {
        // Ice/Water palette (Blue -> White)
        const t = normalized;
        const r = Math.floor(59 + (255 - 59) * t);
        const g = Math.floor(130 + (255 - 130) * t);
        const b = 255;
        return `rgb(${r}, ${g}, ${b})`;
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      const particles = particlesRef.current;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = getParticleColor(p);
        ctx.fill();
      }
    };

    const loop = () => {
      if (!isPaused) {
        accumRef.current += speed;
        const steps = Math.floor(accumRef.current);
        accumRef.current -= steps;

        for (let i = 0; i < steps; i++) {
          updatePhysics();
        }

        if (steps > 0) {
          const oldTens = Math.floor(frameCountRef.current / 10);
          frameCountRef.current += steps;
          const newTens = Math.floor(frameCountRef.current / 10);

          if (newTens > oldTens) {
            timeRef.current += 1;
            const particles = particlesRef.current;
            let metalKE = 0;
            let iceKE = 0;
            let metalCount = 0;
            let iceCount = 0;

            for (let i = 0; i < particles.length; i++) {
              const p = particles[i];
              const ke = p.vx * p.vx + p.vy * p.vy;
              if (p.type === 'metal') {
                metalKE += ke;
                metalCount++;
              } else {
                iceKE += ke;
                iceCount++;
              }
            }

            onStatsUpdate({
              time: timeRef.current,
              metalKE: metalCount > 0 ? metalKE / metalCount : 0,
              iceKE: iceCount > 0 ? iceKE / iceCount : 0,
            });
          }
        }
      }

      draw();
      animationRef.current = requestAnimationFrame(loop);
    };

    animationRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [speed, isPaused, onStatsUpdate]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="w-full h-auto bg-zinc-950 block"
    />
  );
}
