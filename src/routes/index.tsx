import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Flappy Bird" }, { name: "description", content: "Classic Flappy Bird remake in your browser." }] }),
  component: Index,
});

const W = 400, H = 600, GROUND = 520, PIPE_W = 64;
// Difficulty ramps with score: starts gentle, reaches full speed around 40 points.
const level = (score: number) => Math.min(1, score / 40);
const speedAt = (s: number) => 1.5 + level(s) * 1.3;
const gapAt = (s: number) => 190 - level(s) * 50;
const spacingAt = (s: number) => 230 - level(s) * 50;
const GRAV = 0.25, FLAP = -5.8, MAX_FALL = 7;

function Index() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!; const ctx = c.getContext("2d")!;
    let state: "ready" | "play" | "over" = "ready";
    let y = 260, vy = 0, frame = 0, score = 0, groundX = 0;
    let best = Number(localStorage.getItem("flappy-best") || 0);
    let pipes: { x: number; top: number; gap: number; passed: boolean }[] = [];
    const reset = () => { state = "ready"; y = 260; vy = 0; pipes = []; score = 0; frame = 0; dist = 0; };
    const flap = () => {
      if (state === "over") return reset();
      if (state === "ready") state = "play";
      vy = FLAP;
    };
    const key = (e: KeyboardEvent) => { if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); flap(); } };
    const down = (e: PointerEvent) => { e.preventDefault(); flap(); };
    window.addEventListener("keydown", key); c.addEventListener("pointerdown", down);
    const BX = 100, R = 14;
    let raf = 0, last = performance.now(), dist = 0;
    const loop = (now: number) => {
      const dt = Math.min(2, (now - last) / (1000 / 60)); last = now;
      frame += dt; const SPEED = speedAt(score) * dt;
      if (state !== "over") groundX = (groundX - SPEED) % 24;
      if (state === "ready") y = 260 + Math.sin(frame / 10) * 6;
      if (state === "play") {
        vy = Math.min(MAX_FALL, vy + GRAV * dt); y += vy * dt;
        dist += SPEED;
        if (dist >= spacingAt(score) || pipes.length === 0) { dist = 0; const gap = gapAt(score); pipes.push({ x: W, top: 70 + Math.random() * (GROUND - gap - 140), gap, passed: false }); }
        for (const p of pipes) {
          p.x -= SPEED;
          if (!p.passed && p.x + PIPE_W < BX) { p.passed = true; score++; }
          if (BX + R > p.x && BX - R < p.x + PIPE_W && (y - R < p.top || y + R > p.top + p.gap)) state = "over";
        }
        pipes = pipes.filter((p) => p.x > -PIPE_W);
        if (y - R < 0) { y = R; vy = 0; }
        if (y + R > GROUND) state = "over";
        if (state === "over") { best = Math.max(best, score); localStorage.setItem("flappy-best", String(best)); }
      }
      if (state === "over" && y + R < GROUND) { vy = Math.min(MAX_FALL, vy + GRAV * dt); y = Math.min(y + vy * dt, GROUND - R); }
      // sky
      ctx.fillStyle = "#4ec0ca"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#e8f6f0";
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(i * 80 + 20, 450, 45, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = "#5ee270"; ctx.fillRect(0, 470, W, 50);
      // pipes
      for (const p of pipes) {
        for (const [py, ph, capY] of [[0, p.top, p.top - 24], [p.top + p.gap, GROUND - p.top - p.gap, p.top + p.gap]] as [number, number, number][]) {
          ctx.fillStyle = "#73bf2e"; ctx.fillRect(p.x, py, PIPE_W, ph);
          ctx.fillStyle = "#9ce659"; ctx.fillRect(p.x + 6, py, 8, ph);
          ctx.fillStyle = "#73bf2e"; ctx.fillRect(p.x - 4, capY, PIPE_W + 8, 24);
          ctx.strokeStyle = "#543847"; ctx.lineWidth = 3;
          ctx.strokeRect(p.x, py, PIPE_W, ph); ctx.strokeRect(p.x - 4, capY, PIPE_W + 8, 24);
        }
      }
      // ground
      ctx.fillStyle = "#ded895"; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = "#73bf2e"; ctx.fillRect(0, GROUND, W, 14);
      ctx.fillStyle = "#9ce659";
      for (let x = groundX; x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x, GROUND + 14); ctx.lineTo(x + 12, GROUND); ctx.lineTo(x + 24, GROUND); ctx.lineTo(x + 12, GROUND + 14); ctx.fill(); }
      ctx.strokeStyle = "#543847"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();
      // bird
      ctx.save(); ctx.translate(BX, y);
      ctx.rotate(state === "ready" ? 0 : Math.max(-0.5, Math.min(1.4, vy / 7)));
      ctx.fillStyle = "#f8d030"; ctx.strokeStyle = "#543847"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(0, 0, R + 3, R, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const wing = state === "over" ? 0 : Math.sin(frame / 3) * 5;
      ctx.fillStyle = "#fff6d0"; ctx.beginPath(); ctx.ellipse(-7, 2 + wing, 8, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(7, -5, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(9, -5, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f05a28"; ctx.beginPath(); ctx.ellipse(15, 3, 8, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      // text
      const txt = (s: string, x: number, yy: number, size: number) => {
        ctx.font = `bold ${size}px "Press Start 2P", Impact, sans-serif`; ctx.textAlign = "center";
        ctx.lineWidth = 6; ctx.strokeStyle = "#543847"; ctx.strokeText(s, x, yy); ctx.fillStyle = "#fff"; ctx.fillText(s, x, yy);
      };
      if (state === "play") txt(String(score), W / 2, 90, 48);
      if (state === "ready") { txt("Flappy Bird", W / 2, 150, 40); txt("Tap or press Space", W / 2, 340, 20); }
      if (state === "over") {
        txt("Game Over", W / 2, 170, 44);
        ctx.fillStyle = "#ded895"; ctx.strokeStyle = "#543847"; ctx.lineWidth = 3;
        ctx.fillRect(90, 210, 220, 120); ctx.strokeRect(90, 210, 220, 120);
        txt(`Score ${score}`, W / 2, 260, 26); txt(`Best ${best}`, W / 2, 305, 26);
        txt("Tap to restart", W / 2, 390, 20);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("keydown", key); c.removeEventListener("pointerdown", down); };
  }, []);
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#2b2135] p-4">
      <h1 className="sr-only">Flappy Bird</h1>
      <canvas ref={ref} width={W} height={H} aria-label="Flappy Bird game"
        className="h-auto max-h-[95vh] w-full max-w-[400px] touch-none rounded-lg shadow-2xl select-none" style={{ aspectRatio: `${W}/${H}` }} />
    </main>
  );
}
