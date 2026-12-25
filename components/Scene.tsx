"use client";

import { useEffect, useRef } from "react";

const PX = 3; // 도트 한 칸 크기
const FRAME = 1000 / 18; // 일부러 낮은 프레임으로 끊어서 도트 게임처럼 보이게 한다

function usePixelCanvas(setup: (ctx: CanvasRenderingContext2D, still: boolean) => { resize: (w: number, h: number) => void; draw: (t: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { resize, draw } = setup(ctx, still);
    let raf = 0;
    let last = 0;
    let width = 0;

    const fit = () => {
      const box = canvas.getBoundingClientRect();
      // 폰에서 주소창이 접힐 때마다 눈이 다시 뿌려지지 않게, 폭이 바뀔 때만 새로 만든다.
      if (Math.abs(box.width - width) < 1 && canvas.height >= Math.ceil(box.height / PX)) return;
      width = box.width;
      canvas.width = Math.ceil(box.width / PX);
      canvas.height = Math.ceil(box.height / PX);
      resize(canvas.width, canvas.height);
      draw(0);
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < FRAME) return;
      last = now;
      draw(now);
    };

    fit();
    window.addEventListener("resize", fit);
    if (!still) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}

/* 눈: 멀리 있는 건 작고 어둡고 느리게, 가까운 건 크고 하얗고 빠르게 */
const LAYERS = [
  { size: 1, color: "#8f9bd6", speed: 0.35, share: 0.45 },
  { size: 1, color: "#d5ddfa", speed: 0.6, share: 0.3 },
  { size: 2, color: "#ffffff", speed: 0.9, share: 0.17 },
  { size: 3, color: "#ffffff", speed: 1.15, share: 0.08 },
];

function Snow() {
  const ref = usePixelCanvas((ctx) => {
    let w = 0;
    let h = 0;
    let flakes: { x: number; y: number; layer: (typeof LAYERS)[number]; phase: number }[] = [];
    return {
      resize(nw, nh) {
        w = nw;
        h = nh;
        const total = Math.min(220, Math.round((w * h) / 320));
        flakes = LAYERS.flatMap((layer) =>
          Array.from({ length: Math.round(total * layer.share) }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            layer,
            phase: Math.random() * Math.PI * 2,
          })),
        );
      },
      draw(t) {
        ctx.clearRect(0, 0, w, h);
        const wind = Math.sin(t / 5200) * 0.35;
        for (const f of flakes) {
          f.y += f.layer.speed;
          f.x += wind * f.layer.speed + Math.sin(t / 900 + f.phase) * 0.18;
          if (f.y > h + 2) {
            f.y = -3;
            f.x = Math.random() * w;
          }
          if (f.x < -3) f.x = w + 2;
          if (f.x > w + 3) f.x = -2;
          const x = Math.round(f.x);
          const y = Math.round(f.y);
          ctx.fillStyle = f.layer.color;
          if (f.layer.size === 3) {
            ctx.fillRect(x - 1, y, 3, 1);
            ctx.fillRect(x, y - 1, 1, 3);
          } else {
            ctx.fillRect(x, y, f.layer.size, f.layer.size);
          }
        }
      },
    };
  });
  return <canvas ref={ref} className="snow" />;
}

/** 투표를 마친 사람에게만 터지는 불꽃놀이 */
export function Fireworks() {
  const ref = usePixelCanvas((ctx, still) => {
    const colors = ["#ff5a5f", "#ffd24d", "#5fd08a", "#6cb4ff", "#ff9bd0", "#ffffff"];
    let w = 0;
    let h = 0;
    let next = 0;
    let rockets: { x: number; y: number; top: number; color: string }[] = [];
    let sparks: { x: number; y: number; vx: number; vy: number; life: number; color: string }[] = [];
    const burst = (x: number, y: number, color: string) => {
      const n = 22;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        for (const v of [1.5, 0.8]) {
          sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 16 + Math.random() * 8, color: v > 1 ? color : "#fff3c4" });
        }
      }
    };
    return {
      resize(nw, nh) {
        w = nw;
        h = nh;
        if (still) {
          burst(w * 0.25, h * 0.16, colors[1]);
          burst(w * 0.76, h * 0.12, colors[4]);
          for (const s of sparks) {
            s.x += s.vx * 7;
            s.y += s.vy * 7;
          }
        }
      },
      draw(t) {
        ctx.clearRect(0, 0, w, h);
        if (t > next && !still) {
          next = t + 700 + Math.random() * 900;
          rockets.push({ x: w * (0.1 + Math.random() * 0.8), y: h * 0.8, top: h * (0.07 + Math.random() * 0.22), color: colors[Math.floor(Math.random() * colors.length)] });
        }
        rockets = rockets.filter((r) => {
          r.y -= h * 0.028;
          ctx.fillStyle = "#fff3c4";
          ctx.fillRect(Math.round(r.x), Math.round(r.y), 1, 3);
          if (r.y > r.top) return true;
          burst(r.x, r.y, r.color);
          return false;
        });
        sparks = sparks.filter((s) => {
          if (!still) {
            s.x += s.vx;
            s.y += s.vy;
            s.vx *= 0.95;
            s.vy = s.vy * 0.95 + 0.045;
            s.life -= 1;
          }
          const dying = s.life < 6;
          if (!dying || Math.round(s.life) % 2) {
            ctx.fillStyle = s.color;
            const size = dying ? 1 : 2;
            ctx.fillRect(Math.round(s.x), Math.round(s.y), size, size);
          }
          return s.life > 0;
        });
      },
    };
  });
  return <canvas ref={ref} className="fireworks" aria-hidden />;
}

export function Scene() {
  return (
    <div className="scene" aria-hidden>
      <div className="stars" />
      <div className="village" />
      <div className="village lights" />
      <Snow />
    </div>
  );
}
