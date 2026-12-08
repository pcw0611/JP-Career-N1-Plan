import { useEffect, useRef } from 'react';
import type { SkyPhase } from '../lib/calendar';

interface Petal {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rotation: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  opacity: number;
  tint: number; // 0: soft white-pink, 1: cherry blush, 2: rose petal
}

interface SakuraFallProps {
  sky: SkyPhase;
}

function drawPetal(
  ctx: CanvasRenderingContext2D,
  p: Petal,
  isDay: boolean,
) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rotation);
  const tilt = 0.48 + 0.52 * Math.abs(Math.cos(p.flip));
  ctx.scale(1, tilt);

  const w = p.size;
  const h = p.size * 1.38;

  const alpha = isDay ? Math.min(0.88, p.opacity + 0.1) : p.opacity;
  let fillTop = `rgba(255, 241, 246, ${alpha})`;
  let fillBot = `rgba(249, 168, 212, ${alpha})`;
  if (p.tint === 1) {
    fillTop = `rgba(253, 224, 236, ${alpha})`;
    fillBot = `rgba(244, 114, 182, ${alpha * 0.92})`;
  } else if (p.tint === 2) {
    fillTop = `rgba(254, 205, 211, ${alpha})`;
    fillBot = `rgba(251, 113, 133, ${alpha * 0.85})`;
  }

  const grad = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
  grad.addColorStop(0, fillTop);
  grad.addColorStop(1, fillBot);
  ctx.fillStyle = grad;

  // Classic notched sakura petal silhouette
  ctx.beginPath();
  ctx.moveTo(0, h * 0.52);
  ctx.bezierCurveTo(-w * 0.78, h * 0.2, -w * 0.72, -h * 0.38, -w * 0.16, -h * 0.48);
  ctx.lineTo(0, -h * 0.30);
  ctx.lineTo(w * 0.16, -h * 0.48);
  ctx.bezierCurveTo(w * 0.72, -h * 0.38, w * 0.78, h * 0.2, 0, h * 0.52);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export default function SakuraFall({ sky }: SakuraFallProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const skyRef = useRef<SkyPhase>(sky);
  skyRef.current = sky;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const petalCount = Math.min(28, Math.max(14, Math.floor((width * height) / 48000)));
    const createPetal = (randomY: boolean): Petal => {
      const size = 3.5 + Math.random() * 3.0;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -18 - Math.random() * 40,
        size,
        speedY: 0.14 + (size / 14) * 0.16 + Math.random() * 0.10, // slow, calm spring drift
        speedX: 0.08 + Math.random() * 0.14,
        swayAmp: 0.16 + Math.random() * 0.26,
        swayFreq: 0.004 + Math.random() * 0.006,
        phase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.009,
        flip: Math.random() * Math.PI * 2,
        flipSpeed: 0.007 + Math.random() * 0.010,
        opacity: 0.24 + Math.random() * 0.22,
        tint: Math.floor(Math.random() * 3),
      };
    };

    const petals: Petal[] = Array.from({ length: petalCount }, () => createPetal(true));

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 1;
      ctx.clearRect(0, 0, width, height);
      const isDay = skyRef.current === 'day';

      for (const p of petals) {
        if (!reducedMotion) {
          p.y += p.speedY;
          p.x += p.speedX + Math.sin(tick * p.swayFreq + p.phase) * p.swayAmp;
          p.rotation += p.spin;
          p.flip += p.flipSpeed;

          if (p.y > height + 20) {
            Object.assign(p, createPetal(false));
          } else if (p.x > width + 24) {
            p.x = -20;
          } else if (p.x < -24) {
            p.x = width + 20;
          }
        }
        drawPetal(ctx, p, isDay);
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    render();
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas ref={canvasRef} className="sakura-canvas" aria-hidden="true" />;
}
