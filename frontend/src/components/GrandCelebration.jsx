import React, { useEffect, useRef, useState } from "react";

const CONFETTI_COLORS = [
  "#10B981", // Emerald
  "#FBBF24", // Gold
  "#6366F1", // Indigo
  "#F43F5E", // Rose
  "#38BDF8", // Sky
  "#A855F7", // Violet
  "#FFFFFF", // Sparkle White
];

function playCelebrationFanfare() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    // Uplifting major fanfare notes: C5 -> E5 -> G5 -> C6 (with rich shimmer)
    const notes = [
      { freq: 523.25, start: 0.0, dur: 0.16, gain: 0.14 },
      { freq: 659.25, start: 0.11, dur: 0.16, gain: 0.14 },
      { freq: 783.99, start: 0.22, dur: 0.18, gain: 0.15 },
      { freq: 1046.5, start: 0.34, dur: 0.65, gain: 0.18 },
      // Warm chord layer on the climax
      { freq: 523.25, start: 0.34, dur: 0.6, gain: 0.07 },
      { freq: 659.25, start: 0.34, dur: 0.6, gain: 0.07 },
      { freq: 783.99, start: 0.34, dur: 0.6, gain: 0.07 },
    ];

    notes.forEach(({ freq, start, dur, gain }) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + start);

      g.gain.setValueAtTime(0.001, now + start);
      g.gain.exponentialRampToValueAtTime(gain, now + start + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0008, now + start + dur);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.05);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore audio restriction errors
  }
}

export default function GrandCelebration({
  title = "Grand Submission!",
  subtitle = "Loan application submitted successfully for verification.",
  badgeText = "Success • Sent for Approval",
  details = [],
  durationMs = 5000,
  buttonLabel = "Continue",
  onDone,
}) {
  const canvasRef = useRef(null);
  const doneCalledRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(durationMs / 1000));
  const [progress, setProgress] = useState(100);

  const handleContinue = () => {
    if (doneCalledRef.current) return;
    doneCalledRef.current = true;
    onDoneRef.current?.();
  };

  // Trigger celebratory fanfare + gentle vibration
  useEffect(() => {
    playCelebrationFanfare();
    try {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([70, 40, 110, 40, 160]);
      }
    } catch {
      // Ignore vibration errors
    }
  }, []);

  // Countdown & auto-redirect progress
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, durationMs - elapsed);
      setProgress((remaining / durationMs) * 100);
      setSecondsLeft(Math.ceil(remaining / 1000));
      if (remaining <= 0) {
        clearInterval(timer);
        handleContinue();
      }
    }, 50);

    return () => clearInterval(timer);
  }, [durationMs]);

  // Multi-wave Confetti + Aerial Fireworks Canvas Animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const particles = [];

    const spawnBurst = (x, y, count, speedMin, speedMax, spread = Math.PI * 2, baseAngle = 0) => {
      const shapes = ["rect", "circle", "diamond", "star"];
      for (let i = 0; i < count; i++) {
        const angle = baseAngle + (Math.random() - 0.5) * spread;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 5 + Math.random() * 7,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          shape: shapes[Math.floor(Math.random() * shapes.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.25,
          tilt: Math.random() * Math.PI,
          vtilt: 0.08 + Math.random() * 0.12,
          gravity: 0.16 + Math.random() * 0.08,
          drag: 0.985,
          life: 1,
          decay: 0.004 + Math.random() * 0.004,
        });
      }
    };

    const spawnRain = (count) => {
      const w = window.innerWidth;
      const shapes = ["rect", "diamond", "star"];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: -15 - Math.random() * 140,
          vx: (Math.random() - 0.5) * 2.4,
          vy: 2 + Math.random() * 3.5,
          size: 5 + Math.random() * 6,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          shape: shapes[Math.floor(Math.random() * shapes.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.18,
          tilt: Math.random() * Math.PI,
          vtilt: 0.07 + Math.random() * 0.1,
          gravity: 0.05,
          drag: 0.995,
          life: 1,
          decay: 0.003 + Math.random() * 0.003,
        });
      }
    };

    const w = window.innerWidth;
    const h = window.innerHeight;

    // Wave 1: Side cannons + center explosion
    spawnBurst(0, h * 0.85, 65, 9, 18, Math.PI * 0.45, -Math.PI * 0.33);
    spawnBurst(w, h * 0.85, 65, 9, 18, Math.PI * 0.45, -Math.PI * 0.67);
    spawnBurst(w * 0.5, h * 0.42, 70, 4, 14);
    spawnRain(55);

    // Wave 2 & 3: Aerial fireworks
    const t1 = setTimeout(() => {
      const cw = window.innerWidth;
      const ch = window.innerHeight;
      spawnBurst(cw * 0.25, ch * 0.25, 55, 4, 12);
      spawnBurst(cw * 0.75, ch * 0.22, 55, 4, 12);
    }, 450);

    const t2 = setTimeout(() => {
      const cw = window.innerWidth;
      const ch = window.innerHeight;
      spawnBurst(cw * 0.5, ch * 0.18, 65, 5, 14);
      spawnRain(45);
    }, 950);

    const t3 = setTimeout(() => {
      const cw = window.innerWidth;
      const ch = window.innerHeight;
      spawnBurst(cw * 0.2, ch * 0.35, 45, 4, 11);
      spawnBurst(cw * 0.8, ch * 0.35, 45, 4, 11);
    }, 1550);

    const drawStar = (cx, cy, r) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const outerAngle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const innerAngle = outerAngle + Math.PI / 5;
        if (i === 0) ctx.moveTo(cx + Math.cos(outerAngle) * r, cy + Math.sin(outerAngle) * r);
        else ctx.lineTo(cx + Math.cos(outerAngle) * r, cy + Math.sin(outerAngle) * r);
        ctx.lineTo(cx + Math.cos(innerAngle) * (r * 0.45), cy + Math.sin(innerAngle) * (r * 0.45));
      }
      ctx.closePath();
      ctx.fill();
    };

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        p.tilt += p.vtilt;
        p.life -= p.decay;

        if (p.life <= 0 || p.y > window.innerHeight + 60) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life * 1.4);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.tilt))));
        ctx.fillStyle = p.color;

        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === "diamond") {
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-p.size * 0.45, -p.size * 0.45, p.size * 0.9, p.size * 0.9);
        } else if (p.shape === "star") {
          drawStar(0, 0, p.size * 0.65);
        } else {
          ctx.fillRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
        }
        ctx.restore();
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* Rich Festive Backdrop */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950/90 via-indigo-950/90 to-emerald-950/90 backdrop-blur-md animate-[fadeIn_0.3s_ease-out]" />

      {/* Rotating Sunburst Glow */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
        <div className="w-[620px] h-[620px] rounded-full bg-gradient-to-r from-emerald-400/20 via-amber-300/20 to-indigo-400/20 blur-3xl animate-pulse" />
        <div className="absolute w-[520px] h-[520px] rounded-full border border-amber-300/15 animate-[spin_18s_linear_infinite]" />
        <div className="absolute w-[390px] h-[390px] rounded-full border border-emerald-300/20 animate-[spin_12s_linear_infinite_reverse]" />
      </div>

      {/* Fireworks & Confetti Layer */}
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-[205]" />

      {/* Grand Celebration Card */}
      <div className="relative z-[210] w-full max-w-md bg-white rounded-[2.75rem] p-7 sm:p-9 text-center shadow-[0_30px_80px_rgba(16,185,129,0.35)] border-2 border-amber-200/80 animate-[celebrationPop_0.55s_cubic-bezier(0.175,0.885,0.32,1.275)] overflow-hidden">
        {/* Top Golden-Emerald Ribbon Accent */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-500 via-amber-400 to-indigo-500" />

        {/* Corner Sparkle Accents */}
        <span className="absolute top-5 left-6 text-amber-400 text-xl animate-bounce pointer-events-none select-none">✦</span>
        <span className="absolute top-6 right-7 text-emerald-500 text-lg animate-pulse pointer-events-none select-none">★</span>
        <span className="absolute bottom-24 left-5 text-indigo-400 text-sm animate-ping pointer-events-none select-none">✦</span>

        {/* Trophy / Check Centerpiece */}
        <div className="relative w-28 h-28 mx-auto mb-5 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-emerald-400/25 animate-ping" />
          <div className="absolute -inset-2 rounded-full bg-gradient-to-tr from-amber-300/40 via-emerald-300/30 to-indigo-300/40 blur-md" />
          <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 text-white flex items-center justify-center shadow-2xl shadow-emerald-500/40 ring-4 ring-amber-300/80">
            <svg className="w-12 h-12 drop-shadow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                className="animate-[drawCheck_0.55s_ease-out_0.15s_both]"
                strokeDasharray="36"
                strokeDashoffset="0"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3.5"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <div className="absolute -top-1 -right-1 w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-lg border-2 border-white animate-bounce">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
            </svg>
          </div>
        </div>

        {/* Celebratory Pill Badge */}
        <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-emerald-50 via-amber-50 to-emerald-50 border border-amber-200/80 text-emerald-700 text-[10px] font-black uppercase tracking-[0.2em] mb-3 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{badgeText}</span>
        </div>

        <h3 className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-emerald-700 via-teal-700 to-indigo-700 bg-clip-text text-transparent tracking-tight leading-tight mb-2">
          {title}
        </h3>
        <p className="text-gray-500 font-semibold text-sm leading-relaxed mb-5 px-2">
          {subtitle}
        </p>

        {/* Submission Receipt Summary */}
        {details.length > 0 && (
          <div className="bg-gradient-to-br from-slate-50 to-emerald-50/40 rounded-2xl p-4 border border-emerald-100/80 mb-5 text-left space-y-2 shadow-inner">
            {details.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-3 text-xs">
                <span className="font-bold uppercase tracking-wider text-[10px] text-gray-400">
                  {item.label}
                </span>
                <span className="font-black text-gray-800 truncate">{item.value}</span>
              </div>
            ))}
          </div>
        )}

        {/* Action Button */}
        <button
          type="button"
          onClick={handleContinue}
          className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 text-white font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-emerald-200 hover:shadow-2xl hover:brightness-105 active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          <span>{buttonLabel}</span>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </button>

        {/* Smooth Auto-Redirect Progress Bar */}
        <div className="mt-4">
          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-indigo-500 transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-400 mt-2">
            Redirecting automatically in {secondsLeft}s
          </p>
        </div>
      </div>
    </div>
  );
}
