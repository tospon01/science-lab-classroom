import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Trash2,
  Gauge,
  Scale,
  ArrowLeft,
  ArrowRight,
  Plus,
  Info,
  BarChart3,
} from 'lucide-react';
import { useLab } from '../../context/LabContext';

const SURFACES = [
  {
    id: 'ice',
    name: 'พื้นน้ำแข็ง',
    mu: 0.08,
    desc: 'ผิวเรียบลื่นมาก แรงเสียดทานน้อยที่สุด',
    trackColor: '#CFFAFE',
    borderColor: '#06B6D4',
    accent: '#0891B2',
    emoji: '🧊',
  },
  {
    id: 'wood',
    name: 'พื้นไม้ขัดมัน',
    mu: 0.25,
    desc: 'ผิวเรียบปานกลาง แรงเสียดทานระดับกลาง',
    trackColor: '#FDE68A',
    borderColor: '#D97706',
    accent: '#B45309',
    emoji: '🪵',
  },
  {
    id: 'carpet',
    name: 'พื้นพรม',
    mu: 0.5,
    desc: 'ผิวมีเส้นใยฝืด แรงเสียดทานค่อนข้างมาก',
    trackColor: '#DDD6FE',
    borderColor: '#7C3AED',
    accent: '#6D28D9',
    emoji: '🧶',
  },
  {
    id: 'sandpaper',
    name: 'พื้นกระดาษทราย',
    mu: 0.8,
    desc: 'ผิวขรุขระมาก แรงเสียดทานสูงที่สุด',
    trackColor: '#FECACA',
    borderColor: '#DC2626',
    accent: '#B91C1C',
    emoji: '🧱',
  },
];

const PULLER_TYPES = [
  { id: 'small', label: 'ตัวเล็ก', force: 50, size: 'w-9 h-9 text-xs' },
  { id: 'medium', label: 'ตัวกลาง', force: 100, size: 'w-11 h-11 text-sm' },
  { id: 'large', label: 'ตัวใหญ่', force: 150, size: 'w-12 h-12 text-base' },
];

const MAX_DISTANCE_METERS = 30;
const G = 10; // m/s^2 for intuitive primary-school numbers

export default function ForcesLab() {
  const { completeMission, triggerSound } = useLab();

  const [subMode, setSubMode] = useState('friction'); // 'friction' | 'tug'

  // === FRICTION TRACK STATE ===
  const [surfaceId, setSurfaceId] = useState('wood');
  const [mass, setMass] = useState(2); // 1..5 kg
  const [pushForce, setPushForce] = useState(40); // 10..100 N
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState('idle'); // 'idle' | 'pushing' | 'gliding' | 'stopped' | 'stuck'
  const [simTelemetry, setSimTelemetry] = useState({ distance: 0, velocity: 0, time: 0 });
  const [trials, setTrials] = useState([]);
  const [testedSurfaces, setTestedSurfaces] = useState({});

  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const stateRef = useRef({
    x: 0,
    v: 0,
    t: 0,
    phase: 'idle',
    shake: 0,
  });

  const surface = SURFACES.find((s) => s.id === surfaceId) || SURFACES[1];
  const normalForce = mass * G;
  const maxFriction = Number((surface.mu * normalForce).toFixed(1));
  const netPushForce = Math.max(0, Number((pushForce - maxFriction).toFixed(1)));

  // === TUG OF WAR STATE ===
  const [leftTeam, setLeftTeam] = useState([100]); // array of force values
  const [rightTeam, setRightTeam] = useState([150]);
  const [tugRunning, setTugRunning] = useState(false);
  const [tugOffset, setTugOffset] = useState(0); // -100 to +100
  const [tugResult, setTugResult] = useState(null); // null | 'left' | 'right' | 'balanced'
  const tugAnimRef = useRef(null);

  const leftForce = leftTeam.reduce((a, b) => a + b, 0);
  const rightForce = rightTeam.reduce((a, b) => a + b, 0);
  const tugNet = rightForce - leftForce; // > 0 right wins, < 0 left wins

  // Draw Friction Track on Canvas
  const drawTrack = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Sky / Lab wall background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#F8FAFC');
    bgGrad.addColorStop(1, '#EFF6FF');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const trackY = 205;
    const startX = 148;
    const trackLenPx = W - 200;

    // Distance ruler background
    ctx.fillStyle = surface.trackColor;
    ctx.fillRect(0, trackY, W, H - trackY);

    // Surface texture details
    ctx.strokeStyle = surface.borderColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, trackY);
    ctx.lineTo(W, trackY);
    ctx.stroke();

    if (surface.id === 'ice') {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      for (let i = 20; i < W; i += 65) {
        ctx.beginPath();
        ctx.moveTo(i, trackY + 12);
        ctx.lineTo(i + 24, trackY + 26);
        ctx.stroke();
      }
    } else if (surface.id === 'wood') {
      ctx.strokeStyle = 'rgba(180,83,9,0.22)';
      ctx.lineWidth = 2;
      for (let y = trackY + 14; y < H; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
    } else if (surface.id === 'carpet') {
      ctx.strokeStyle = 'rgba(109,40,217,0.35)';
      ctx.lineWidth = 2;
      for (let x = 6; x < W; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, trackY);
        ctx.lineTo(x + 4, trackY - 6);
        ctx.stroke();
      }
    } else if (surface.id === 'sandpaper') {
      ctx.fillStyle = 'rgba(153,27,27,0.38)';
      for (let x = 8; x < W; x += 10) {
        for (let y = trackY + 6; y < H - 18; y += 10) {
          ctx.fillRect(x + ((y * 7) % 5), y, 3, 3);
        }
      }
    }

    // Distance ticks (every 5m)
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 12px Prompt, sans-serif';
    ctx.textAlign = 'center';
    for (let m = 0; m <= MAX_DISTANCE_METERS; m += 5) {
      const px = startX + (m / MAX_DISTANCE_METERS) * trackLenPx;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, trackY);
      ctx.lineTo(px, trackY + 11);
      ctx.stroke();
      ctx.fillText(`${m} ม.`, px, trackY + 27);
    }

    // Cart Position
    const sim = stateRef.current;
    const clampedDist = Math.min(sim.x, MAX_DISTANCE_METERS);
    const shakeOffset = sim.shake > 0 ? Math.sin(sim.shake * 25) * 4 : 0;
    const cartX = startX + (clampedDist / MAX_DISTANCE_METERS) * trackLenPx + shakeOffset;
    const cartW = 76;
    const cartH = 38;
    const cartY = trackY - cartH - 12;

    // Shadow under cart
    ctx.fillStyle = 'rgba(15,23,42,0.2)';
    ctx.beginPath();
    ctx.ellipse(cartX, trackY - 1, 44, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Metallic Rolling Wheels with Rotating Spokes
    const wheelAngle = sim.x * 2.4;
    [cartX - 24, cartX + 24].forEach((wx) => {
      // Rubber tire
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(wx, trackY - 12, 13, 0, Math.PI * 2);
      ctx.fill();
      // Metallic rim
      const rimGrad = ctx.createRadialGradient(wx - 2, trackY - 14, 1, wx, trackY - 12, 8);
      rimGrad.addColorStop(0, '#F8FAFC');
      rimGrad.addColorStop(1, '#64748B');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(wx, trackY - 12, 7.5, 0, Math.PI * 2);
      ctx.fill();
      // Rotating spoke line
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(wheelAngle) * 6, trackY - 12 - Math.sin(wheelAngle) * 6);
      ctx.lineTo(wx + Math.cos(wheelAngle) * 6, trackY - 12 + Math.sin(wheelAngle) * 6);
      ctx.stroke();
    });

    // 3D Shaded Anodized Lab Cart Body
    const cartGrad = ctx.createLinearGradient(cartX, cartY, cartX, cartY + cartH);
    cartGrad.addColorStop(0, '#38BDF8');
    cartGrad.addColorStop(0.4, '#0284C7');
    cartGrad.addColorStop(1, '#075985');
    ctx.fillStyle = cartGrad;
    ctx.strokeStyle = '#0C4A6E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cartX - cartW / 2, cartY, cartW, cartH, 9);
    ctx.fill();
    ctx.stroke();

    // Top specular glass highlight on cart
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.roundRect(cartX - cartW / 2 + 5, cartY + 4, cartW - 10, 7, 4);
    ctx.fill();

    // Metallic bumper bar
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(cartX - cartW / 2 + 4, cartY + cartH - 6, cartW - 8, 3);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 13px Prompt, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${mass} กก.`, cartX, cartY + 25);

    // Realistic Brass / Enamel Lab Weight Blocks on Cart (1 kg each)
    const blockPalettes = [
      ['#FDE047', '#CA8A04'],
      ['#6EE7B7', '#059669'],
      ['#C4B5FD', '#7C3AED'],
      ['#F9A8D4', '#DB2777'],
      ['#FCA5A5', '#DC2626'],
    ];
    for (let i = 0; i < mass; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const bx = cartX - 30 + col * 21;
      const by = cartY - 19 - row * 20;
      const [cTop, cBot] = blockPalettes[i % blockPalettes.length];
      const wGrad = ctx.createLinearGradient(bx, by, bx + 18, by + 17);
      wGrad.addColorStop(0, cTop);
      wGrad.addColorStop(1, cBot);
      ctx.fillStyle = wGrad;
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(bx, by, 18, 17, 3.5);
      ctx.fill();
      ctx.stroke();
      // Tiny brass weight knob on top
      ctx.fillStyle = '#FEF9C3';
      ctx.fillRect(bx + 6, by - 2.5, 6, 3);
    }

    // Helper: draw arrow
    const drawArrow = (fromX, fromY, length, color, label, labelOffsetY = -12) => {
      if (Math.abs(length) < 8) return;
      const toX = fromX + length;
      const dir = length >= 0 ? 1 : -1;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, fromY);
      ctx.stroke();

      // Arrowhead
      ctx.beginPath();
      ctx.moveTo(toX, fromY);
      ctx.lineTo(toX - dir * 12, fromY - 7);
      ctx.lineTo(toX - dir * 12, fromY + 7);
      ctx.closePath();
      ctx.fill();

      ctx.font = 'bold 12px Prompt, sans-serif';
      if (dir < 0) {
        ctx.textAlign = 'right';
        ctx.fillText(label, Math.max(96, fromX - 2), fromY + labelOffsetY);
      } else {
        ctx.textAlign = 'left';
        ctx.fillText(label, Math.min(W - 96, fromX + 2), fromY + labelOffsetY);
      }
      ctx.textAlign = 'center';
    };

    // Draw Push Vector (Blue, pointing right) when idle or pushing
    if (sim.phase === 'idle' || sim.phase === 'pushing' || sim.phase === 'stuck') {
      const pushLen = Math.min(130, 34 + pushForce * 0.95);
      drawArrow(
        cartX + cartW / 2 + 8,
        cartY + 18,
        pushLen,
        '#0284C7',
        `แรงผลัก ${pushForce} N`,
        -13
      );
    }

    // Draw Friction Vector (Red, pointing left along ground)
    if (sim.phase !== 'stopped') {
      const activeFriction =
        sim.phase === 'idle' || sim.phase === 'stuck'
          ? Math.min(pushForce, maxFriction)
          : maxFriction;
      const fricLen = Math.min(110, 26 + activeFriction * 1.15);
      drawArrow(
        cartX - cartW / 2 - 8,
        trackY - 18,
        -fricLen,
        '#DC2626',
        `แรงเสียดทาน ${activeFriction.toFixed(0)} N`,
        -13
      );
    }

    // Distance stop flag
    if (sim.phase === 'stopped' && sim.x > 0) {
      const flagW = 72;
      const flagX = cartX > W - flagW - 10 ? cartX - flagW : cartX;
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cartX, cartY - 45);
      ctx.lineTo(cartX, cartY - 82);
      ctx.stroke();
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.roundRect(flagX, cartY - 84, flagW, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px Prompt, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${sim.x.toFixed(1)} ม.`, flagX + flagW / 2, cartY - 68);
    }
  };

  useEffect(() => {
    if (subMode === 'friction') {
      drawTrack();
    }
  }, [subMode, surfaceId, mass, pushForce, phase]);

  // Cleanup animation frames on subMode change and unmount
  useEffect(() => {
    return () => {
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
        animRef.current = null;
      }
      if (tugAnimRef.current) {
        cancelAnimationFrame(tugAnimRef.current);
        tugAnimRef.current = null;
      }
      setIsRunning(false);
      setTugRunning(false);
    };
  }, [subMode]);

  const resetCart = () => {
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    stateRef.current = { x: 0, v: 0, t: 0, phase: 'idle', shake: 0 };
    setIsRunning(false);
    setPhase('idle');
    setSimTelemetry({ distance: 0, velocity: 0, time: 0 });
    drawTrack();
  };

  const handleLaunchCart = () => {
    if (isRunning) return;
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }

    // Record tested surface
    const nextTested = { ...testedSurfaces, [surface.id]: true };
    setTestedSurfaces(nextTested);
    if (nextTested.ice && nextTested.sandpaper) {
      completeMission('f1');
    }

    // Static friction threshold check
    if (pushForce <= maxFriction) {
      triggerSound('error');
      setIsRunning(true);
      stateRef.current = { x: 0, v: 0, t: 0, phase: 'stuck', shake: 1.0 };
      setPhase('stuck');
      setSimTelemetry({ distance: 0, velocity: 0, time: 0 });

      const startTime = performance.now();
      const shakeLoop = (now) => {
        const elapsed = (now - startTime) / 1000;
        if (elapsed < 0.45) {
          stateRef.current.shake = 1 - elapsed / 0.45;
          drawTrack();
          animRef.current = requestAnimationFrame(shakeLoop);
        } else {
          animRef.current = null;
          stateRef.current.shake = 0;
          setIsRunning(false);
          drawTrack();
          setTrials((prev) => [
            {
              id: Date.now(),
              surfaceName: surface.name,
              surfaceId: surface.id,
              mass,
              pushForce,
              maxFriction,
              distance: 0,
              moved: false,
            },
            ...prev.slice(0, 7),
          ]);
        }
      };
      animRef.current = requestAnimationFrame(shakeLoop);
      return;
    }

    // Launch!
    triggerSound('launch');
    setIsRunning(true);
    setPhase('pushing');
    stateRef.current = { x: 0, v: 0, t: 0, phase: 'pushing', shake: 0 };

    const pushDuration = 0.75; // seconds of active push
    const aPush = (pushForce - maxFriction) / mass;
    const aFriction = -maxFriction / mass;

    let lastTime = performance.now();

    const step = (now) => {
      const dt = Math.min(0.035, (now - lastTime) / 1000);
      lastTime = now;

      const sim = stateRef.current;
      sim.t += dt;

      if (sim.t <= pushDuration) {
        sim.phase = 'pushing';
        sim.v += aPush * dt;
      } else {
        if (sim.phase === 'pushing') {
          sim.phase = 'gliding';
          setPhase('gliding');
        }
        sim.v = Math.max(0, sim.v + aFriction * dt);
      }

      // Scale down slightly for 30m visible ruler
      sim.x += sim.v * dt * 0.42;

      if (sim.x >= MAX_DISTANCE_METERS) {
        sim.x = MAX_DISTANCE_METERS;
        sim.v = 0;
      }

      setSimTelemetry({
        distance: sim.x,
        velocity: sim.v,
        time: sim.t,
      });

      drawTrack();

      if (sim.t > pushDuration && sim.v <= 0.01) {
        sim.phase = 'stopped';
        setIsRunning(false);
        setPhase('stopped');
        drawTrack();

        const finalDist = Number(sim.x.toFixed(1));
        setTrials((prev) => [
          {
            id: Date.now(),
            surfaceName: surface.name,
            surfaceId: surface.id,
            mass,
            pushForce,
            maxFriction,
            distance: finalDist,
            moved: finalDist > 0,
          },
          ...prev.slice(0, 7),
        ]);

        // Check mission f2: mass >= 4kg moved on carpet or sandpaper
        if (mass >= 4 && (surface.id === 'carpet' || surface.id === 'sandpaper') && finalDist > 0.2) {
          completeMission('f2');
        }
        return;
      }

      animRef.current = requestAnimationFrame(step);
    };

    animRef.current = requestAnimationFrame(step);
  };

  // === TUG OF WAR HANDLERS ===
  const addPuller = (side, force) => {
    if (tugRunning) return;
    triggerSound('click');
    setTugResult(null);
    setTugOffset(0);
    if (side === 'left' && leftTeam.length < 4) {
      setLeftTeam((prev) => [...prev, force]);
    } else if (side === 'right' && rightTeam.length < 4) {
      setRightTeam((prev) => [...prev, force]);
    }
  };

  const removePuller = (side, idx) => {
    if (tugRunning) return;
    triggerSound('click');
    setTugResult(null);
    setTugOffset(0);
    if (side === 'left') {
      setLeftTeam((prev) => prev.filter((_, i) => i !== idx));
    } else {
      setRightTeam((prev) => prev.filter((_, i) => i !== idx));
    }
  };

  const handleStartTug = () => {
    if (tugRunning) return;
    if (leftForce === 0 && rightForce === 0) return;

    triggerSound('launch');
    setTugRunning(true);
    setTugResult(null);
    setTugOffset(0);

    const start = performance.now();
    const duration = 1600;

    const animateTug = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      if (tugNet === 0) {
        // Balanced vibration in center
        setTugOffset(Math.sin(progress * Math.PI * 16) * 4 * (1 - progress));
      } else {
        const dir = tugNet > 0 ? 1 : -1;
        const speedFactor = Math.min(1, Math.abs(tugNet) / 150 + 0.35);
        const eased = 1 - Math.pow(1 - progress, 2);
        setTugOffset(dir * eased * 82 * speedFactor);
      }

      if (progress < 1) {
        tugAnimRef.current = requestAnimationFrame(animateTug);
      } else {
        setTugRunning(false);
        if (tugNet === 0) {
          setTugResult('balanced');
          if (leftForce > 0 && rightForce > 0) {
            completeMission('f3');
          }
        } else {
          setTugResult(tugNet > 0 ? 'right' : 'left');
          triggerSound('success');
        }
      }
    };

    tugAnimRef.current = requestAnimationFrame(animateTug);
  };

  const maxTrialDistance = Math.max(10, ...trials.map((t) => t.distance));

  return (
    <div className="space-y-5">
      {/* Sub-mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-card">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              triggerSound('click');
              setSubMode('friction');
            }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
              subMode === 'friction'
                ? 'bg-sky-600 text-white shadow-md shadow-sky-600/25'
                : 'bg-slate-100 text-slate-700 hover:bg-sky-50 hover:text-sky-700'
            }`}
          >
            <Gauge className="w-4 h-4" />
            1. รางทดลองแรงเสียดทาน & มวล
          </button>
          <button
            onClick={() => {
              triggerSound('click');
              setSubMode('tug');
            }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
              subMode === 'tug'
                ? 'bg-sky-600 text-white shadow-md shadow-sky-600/25'
                : 'bg-slate-100 text-slate-700 hover:bg-sky-50 hover:text-sky-700'
            }`}
          >
            <Scale className="w-4 h-4" />
            2. ชักเย่อแรงลัพธ์ (Net Force)
          </button>
        </div>

        {subMode === 'friction' && (
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`px-2.5 py-1 rounded-full font-bold ${
                testedSurfaces.ice ? 'bg-cyan-100 text-cyan-800' : 'bg-slate-100 text-slate-400'
              }`}
            >
              {testedSurfaces.ice ? '✓' : '○'} ทดสอบน้ำแข็ง
            </span>
            <span
              className={`px-2.5 py-1 rounded-full font-bold ${
                testedSurfaces.sandpaper ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-400'
              }`}
            >
              {testedSurfaces.sandpaper ? '✓' : '○'} ทดสอบกระดาษทราย
            </span>
          </div>
        )}
      </div>

      {/* === SUB-MODE 1: FRICTION TRACK === */}
      {subMode === 'friction' && (
        <>
          <div className="bg-white rounded-3xl border-2 border-sky-200/80 shadow-lab overflow-hidden">
            {/* Live status bar */}
            <div className="px-5 py-3 bg-sky-50/70 border-b border-sky-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold text-slate-900 text-sm sm:text-base">
                  {phase === 'stuck'
                    ? `รถไม่ขยับ! แรงผลัก (${pushForce} N) น้อยกว่าหรือเท่ากับแรงเสียดทาน (${maxFriction} N)`
                    : phase === 'stopped'
                    ? `ทดลองสำเร็จ! รถเคลื่อนที่ได้ระยะทาง ${simTelemetry.distance.toFixed(1)} เมตร บน${surface.name}`
                    : phase === 'pushing' || phase === 'gliding'
                    ? `รถกำลังเคลื่อนที่บน${surface.name}...`
                    : `พร้อมทดลองบน${surface.name} — ลองปรับแรงผลักและมวลแล้วกด "ออกแรงผลัก!"`}
                </div>
                <div className="text-xs text-slate-600 font-body">
                  แรงเสียดทานต้านสูงสุดบนพื้นนี้ = {maxFriction} N | แรงลัพธ์ตอนเริ่มผลัก ={' '}
                  <strong className={netPushForce > 0 ? 'text-emerald-700' : 'text-rose-600'}>
                    {netPushForce} N
                  </strong>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={resetCart}
                  className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-sm font-bold flex items-center gap-1.5 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  ตั้งต้นใหม่
                </button>
                <button
                  onClick={handleLaunchCart}
                  disabled={isRunning}
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-400 text-white text-sm font-bold flex items-center gap-1.5 shadow-md shadow-sky-600/25 active:scale-95 transition"
                >
                  <Play className="w-4 h-4 fill-current" />
                  ออกแรงผลัก!
                </button>
              </div>
            </div>

            {/* Canvas Arena */}
            <div className="p-3 sm:p-4 bg-white">
              <canvas
                ref={canvasRef}
                width={760}
                height={265}
                className="w-full h-auto rounded-2xl border border-slate-200"
              />
            </div>

            {/* Controls Grid */}
            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 space-y-4">
              {/* Surface Picker */}
              <div>
                <div className="text-xs font-bold text-slate-600 mb-2">
                  เลือกชนิดพื้นผิวของรางทดลอง:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {SURFACES.map((s) => (
                    <button
                      key={s.id}
                      disabled={isRunning}
                      onClick={() => {
                        triggerSound('click');
                        setSurfaceId(s.id);
                        resetCart();
                      }}
                      className={`p-3 rounded-2xl border-2 text-left transition ${
                        surfaceId === s.id
                          ? 'border-sky-500 bg-white shadow-sm'
                          : 'border-slate-200 bg-white/60 hover:border-sky-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xl">{s.emoji}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          ความฝืด {Math.round(s.mu * 100)}%
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-900">{s.name}</div>
                      <div className="text-[11px] text-slate-500 font-body mt-0.5 leading-snug">
                        {s.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Sliders + Readouts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-bold text-slate-800">แรงผลัก (Push Force)</label>
                    <span className="text-sm font-extrabold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-lg">
                      {pushForce} นิวตัน (N)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    disabled={isRunning}
                    value={pushForce}
                    onChange={(e) => {
                      setPushForce(Number(e.target.value));
                      resetCart();
                    }}
                    className="w-full lab-slider"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>10 N (เบา)</span>
                    <span>55 N</span>
                    <span>100 N (แรงมาก)</span>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-bold text-slate-800">มวลวัตถุบนรถ (Mass)</label>
                    <span className="text-sm font-extrabold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg">
                      {mass} กก. (น้ำหนัก {normalForce} N)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    disabled={isRunning}
                    value={mass}
                    onChange={(e) => {
                      setMass(Number(e.target.value));
                      resetCart();
                    }}
                    className="w-full lab-slider"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>1 กก. (เบา)</span>
                    <span>3 กก.</span>
                    <span>5 กก. (หนักมาก)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Trial Log Table & Comparison Bar Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white p-5 rounded-3xl border border-slate-200 shadow-card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-slate-900 text-base">
                  ตารางบันทึกผลการทดลอง (อัตโนมัติ)
                </h3>
                {trials.length > 0 && (
                  <button
                    onClick={() => setTrials([])}
                    className="text-xs text-slate-500 hover:text-rose-600 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> ล้างตาราง
                  </button>
                )}
              </div>

              {trials.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-sm text-slate-500">
                  กดปุ่ม <strong>"ออกแรงผลัก!"</strong> เพื่อเริ่มเก็บข้อมูลเปรียบเทียบแต่ละพื้นผิวครับ
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-100 text-slate-700">
                      <tr>
                        <th className="py-2 px-3 text-left font-bold">พื้นผิว</th>
                        <th className="py-2 px-2 text-center font-bold">มวล</th>
                        <th className="py-2 px-2 text-center font-bold">แรงผลัก</th>
                        <th className="py-2 px-2 text-center font-bold">แรงเสียดทาน</th>
                        <th className="py-2 px-3 text-right font-bold">ระยะทาง</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trials.map((t) => (
                        <tr key={t.id} className="bg-white">
                          <td className="py-2 px-3 font-semibold text-slate-800">{t.surfaceName}</td>
                          <td className="py-2 px-2 text-center text-slate-600">{t.mass} กก.</td>
                          <td className="py-2 px-2 text-center text-sky-700 font-bold">{t.pushForce} N</td>
                          <td className="py-2 px-2 text-center text-rose-600 font-bold">{t.maxFriction} N</td>
                          <td className="py-2 px-3 text-right font-extrabold text-emerald-700">
                            {t.moved ? `${t.distance} ม.` : 'ไม่ขยับ (0 ม.)'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Visual Distance Bar Chart */}
            <div className="lg:col-span-5 bg-white p-5 rounded-3xl border border-slate-200 shadow-card">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2 mb-3">
                <BarChart3 className="w-4 h-4 text-sky-600" />
                กราฟแท่งเปรียบเทียบระยะทาง
              </h3>
              {trials.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-xs text-slate-500">
                  กราฟจะปรากฏอัตโนมัติเมื่อมีการทดลอง ช่วยให้เปรียบเทียบพื้นลื่นกับพื้นฝืดได้ง่ายขึ้น
                </div>
              ) : (
                <div className="space-y-2.5">
                  {trials.slice(0, 6).map((t) => {
                    const pct = Math.max(4, Math.round((t.distance / maxTrialDistance) * 100));
                    const barColor =
                      t.surfaceId === 'ice'
                        ? 'bg-cyan-500'
                        : t.surfaceId === 'wood'
                        ? 'bg-amber-500'
                        : t.surfaceId === 'carpet'
                        ? 'bg-violet-500'
                        : 'bg-rose-500';
                    return (
                      <div key={t.id}>
                        <div className="flex justify-between text-[11px] font-semibold text-slate-700 mb-1">
                          <span>
                            {t.surfaceName} ({t.mass} กก., {t.pushForce} N)
                          </span>
                          <span className="font-bold text-slate-900">{t.distance} ม.</span>
                        </div>
                        <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${t.distance === 0 ? 3 : pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* === SUB-MODE 2: TUG OF WAR NET FORCE === */}
      {subMode === 'tug' && (
        <div className="bg-white rounded-3xl border-2 border-sky-200/80 shadow-lab overflow-hidden">
          <div className="px-5 py-3.5 bg-sky-50/70 border-b border-sky-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-slate-900 text-base">
                สนามชักเย่อคำนวณแรงลัพธ์ (Net Force)
              </div>
              <div className="text-xs text-slate-600 font-body">
                เลือกเพิ่มนักดึงทั้งทีมสีแดง (ซ้าย) และทีมสีน้ำเงิน (ขวา) แล้วดูทิศทางของแรงลัพธ์
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  triggerSound('click');
                  if (tugAnimRef.current) {
                    cancelAnimationFrame(tugAnimRef.current);
                    tugAnimRef.current = null;
                  }
                  setTugRunning(false);
                  setTugOffset(0);
                  setTugResult(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-sm font-bold flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" /> ตั้งเชือกตรงกลาง
              </button>
              <button
                onClick={handleStartTug}
                disabled={tugRunning || (leftForce === 0 && rightForce === 0)}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-sm font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
              >
                <Play className="w-4 h-4 fill-current" /> เริ่มดึง!
              </button>
            </div>
          </div>

          {/* Net Force Equation Display */}
          <div className="p-5 bg-lab-grid">
            <div className="grid grid-cols-3 gap-3 max-w-2xl mx-auto mb-6">
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-center">
                <div className="text-xs font-bold text-rose-700 flex items-center justify-center gap-1">
                  <ArrowLeft className="w-3.5 h-3.5" /> แรงทีมซ้าย
                </div>
                <div className="text-2xl font-extrabold text-rose-600 mt-0.5">{leftForce} N</div>
              </div>
              <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-3 text-center">
                <div className="text-xs font-bold text-emerald-800">แรงลัพธ์ (Net Force)</div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-0.5">
                  {Math.abs(tugNet)} N
                </div>
                <div className="text-[11px] font-bold text-emerald-700">
                  {tugNet === 0
                    ? 'สมดุล (หยุดนิ่ง)'
                    : tugNet > 0
                    ? 'ทิศไปทางขวา →'
                    : '← ทิศไปทางซ้าย'}
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 text-center">
                <div className="text-xs font-bold text-blue-700 flex items-center justify-center gap-1">
                  แรงทีมขวา <ArrowRight className="w-3.5 h-3.5" />
                </div>
                <div className="text-2xl font-extrabold text-blue-600 mt-0.5">{rightForce} N</div>
              </div>
            </div>

            {/* Visual Arena */}
            <div className="relative bg-white rounded-2xl border border-slate-200 h-52 overflow-hidden flex items-center justify-center">
              {/* Center dashed line */}
              <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 border-l-2 border-dashed border-slate-300" />
              <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-400 bg-white px-2">
                เส้นกึ่งกลาง
              </div>

              {/* Moving Rope + Cart Assembly */}
              <div
                className="relative flex items-center justify-center w-full transition-transform duration-75"
                style={{ transform: `translateX(${tugOffset}px)` }}
              >
                {/* Rope Line */}
                <div className="absolute left-12 right-12 h-2.5 bg-amber-600/80 rounded-full shadow-inner" />

                {/* Left Pullers */}
                <div className="flex items-center gap-2 mr-14 z-10">
                  {leftTeam.map((f, i) => (
                    <button
                      key={`l-${i}`}
                      onClick={() => removePuller('left', i)}
                      title="คลิกเพื่อเอาออก"
                      className="group relative flex flex-col items-center"
                    >
                      <div
                        className={`rounded-full bg-rose-500 text-white font-extrabold flex items-center justify-center border-2 border-white shadow-md group-hover:bg-rose-600 transition ${
                          f === 150 ? 'w-12 h-12 text-xs' : f === 100 ? 'w-10 h-10 text-xs' : 'w-8 h-8 text-[10px]'
                        }`}
                      >
                        {f}N
                      </div>
                      <span className="text-[10px] font-bold text-rose-700 bg-white/90 px-1 rounded mt-1">
                        ซ้าย
                      </span>
                    </button>
                  ))}
                </div>

                {/* Center Cart with ribbon */}
                <div className="z-20 w-16 h-16 rounded-2xl bg-slate-800 border-4 border-amber-400 flex flex-col items-center justify-center text-white shadow-lg shrink-0">
                  <span className="text-lg">🚩</span>
                  <span className="text-[10px] font-bold">เชือก</span>
                </div>

                {/* Right Pullers */}
                <div className="flex items-center gap-2 ml-14 z-10">
                  {rightTeam.map((f, i) => (
                    <button
                      key={`r-${i}`}
                      onClick={() => removePuller('right', i)}
                      title="คลิกเพื่อเอาออก"
                      className="group relative flex flex-col items-center"
                    >
                      <div
                        className={`rounded-full bg-blue-600 text-white font-extrabold flex items-center justify-center border-2 border-white shadow-md group-hover:bg-blue-700 transition ${
                          f === 150 ? 'w-12 h-12 text-xs' : f === 100 ? 'w-10 h-10 text-xs' : 'w-8 h-8 text-[10px]'
                        }`}
                      >
                        {f}N
                      </div>
                      <span className="text-[10px] font-bold text-blue-700 bg-white/90 px-1 rounded mt-1">
                        ขวา
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Result Overlay Banner */}
              {tugResult && (
                <div
                  className={`absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full font-bold text-xs sm:text-sm shadow-md ${
                    tugResult === 'balanced'
                      ? 'bg-emerald-600 text-white'
                      : tugResult === 'left'
                      ? 'bg-rose-600 text-white'
                      : 'bg-blue-600 text-white'
                  }`}
                >
                  {tugResult === 'balanced'
                    ? '⚖️ แรงสมดุล! แรงลัพธ์ = 0 นิวตัน เชือกจึงไม่เคลื่อนที่!'
                    : tugResult === 'left'
                    ? `🏆 ทีมซ้ายชนะ! แรงลัพธ์ ${Math.abs(tugNet)} N ไปทางซ้าย`
                    : `🏆 ทีมขวาชนะ! แรงลัพธ์ ${Math.abs(tugNet)} N ไปทางขวา`}
                </div>
              )}
            </div>
          </div>

          {/* Team Builder Controls */}
          <div className="p-5 bg-slate-50 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Team Controls */}
            <div className="bg-white p-4 rounded-2xl border border-rose-200">
              <div className="flex items-center justify-between mb-3">
                <span className="font-bold text-rose-700 text-sm">เพิ่มนักดึงทีมซ้าย (สูงสุด 4 คน)</span>
                <span className="text-xs text-slate-500">คลิกที่ตัวผู้เล่นเพื่อเอาออก</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {PULLER_TYPES.map((p) => (
                  <button
                    key={p.id}
                    disabled={tugRunning || leftTeam.length >= 4}
                    onClick={() => addPuller('left', p.force)}
                    className="py-2 px-2 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-40 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-center gap-1 transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> {p.label} ({p.force}N)
                  </button>
                ))}
              </div>
            </div>

            {/* Right Team Controls */}
            <div className="bg-white p-4 rounded-2xl border border-blue-200">
              <div className="flex items-center justify-between mb-3">
                <span className="font-bold text-blue-700 text-sm">เพิ่มนักดึงทีมขวา (สูงสุด 4 คน)</span>
                <span className="text-xs text-slate-500">คลิกที่ตัวผู้เล่นเพื่อเอาออก</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {PULLER_TYPES.map((p) => (
                  <button
                    key={p.id}
                    disabled={tugRunning || rightTeam.length >= 4}
                    onClick={() => addPuller('right', p.force)}
                    className="py-2 px-2 rounded-xl bg-blue-50 hover:bg-blue-100 disabled:opacity-40 border border-blue-200 text-blue-800 text-xs font-bold flex items-center justify-center gap-1 transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> {p.label} ({p.force}N)
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="px-5 py-3 bg-white border-t border-slate-100 text-xs text-slate-600 flex items-center gap-2 font-body">
            <Info className="w-4 h-4 text-sky-600 shrink-0" />
            <span>
              <strong>สูตรจำง่าย (ป.5):</strong> แรงไปทิศเดียวกันนำมาบวกกัน • แรงสวนทางกันนำมาลบกัน • ถ้าแรงซ้าย = แรงขวา จะได้แรงลัพธ์ = 0 N (สมดุล)
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
