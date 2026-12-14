import React, { useEffect, useRef, useState } from 'react';
import {
  Magnet,
  Globe2,
  RefreshCw,
  Eye,
  EyeOff,
  Play,
  CheckCircle2,
  XCircle,
  Info,
  Sparkles,
} from 'lucide-react';
import { useLab } from '../../context/LabContext';

const MAGNET_MATERIALS = [
  { id: 'nail', name: 'ตะปูเหล็ก', magnetic: true, emoji: '🔩', desc: 'ทำจากเหล็ก เป็นสารแม่เหล็กจึงถูกดูดติดทันที' },
  { id: 'clip', name: 'คลิปหนีบกระดาษ', magnetic: true, emoji: '📎', desc: 'ทำจากลวดเหล็ก เป็นสารแม่เหล็ก' },
  { id: 'key', name: 'ลูกกุญแจเหล็ก', magnetic: true, emoji: '🔑', desc: 'มีส่วนผสมของเหล็กและนิกเกิล แม่เหล็กดูดได้' },
  { id: 'nut', name: 'นอตเหล็กกล้า', magnetic: true, emoji: '⚙️', desc: 'เหล็กกล้าเป็นสารแม่เหล็กที่แรงดูดสูง' },
  { id: 'foil', name: 'แผ่นอะลูมิเนียมฟอยล์', magnetic: false, emoji: '🪙', desc: 'แม้เป็นโลหะ แต่อะลูมิเนียมไม่ใช่สารแม่เหล็ก!' },
  { id: 'copper', name: 'ลวดทองแดง', magnetic: false, emoji: '🟧', desc: 'ทองแดงนำไฟฟ้าได้ดี แต่ไม่ใช่สารแม่เหล็ก!' },
  { id: 'eraser', name: 'ยางลบ', magnetic: false, emoji: '🩷', desc: 'ยางเป็นอโลหะ แม่เหล็กไม่ดูด' },
  { id: 'ruler', name: 'ไม้บรรทัดพลาสติก', magnetic: false, emoji: '📏', desc: 'พลาสติกไม่ใช่สารแม่เหล็ก' },
];

const PLANETS = [
  {
    id: 'earth',
    name: 'โลก (Earth)',
    g: 9.8,
    ratio: '1.00x',
    emoji: '🌍',
    skyTop: '#0284C7',
    skyBot: '#BAE6FD',
    ground: '#22C55E',
    groundDark: '#15803D',
    desc: 'แรงโน้มถ่วงมาตรฐานของเรา (9.8 m/s²) ดึงทุกอย่างลงสู่พื้นดิน',
  },
  {
    id: 'moon',
    name: 'ดวงจันทร์ (Moon)',
    g: 1.62,
    ratio: '0.17x (1 ใน 6)',
    emoji: '🌕',
    skyTop: '#020617',
    skyBot: '#1E293B',
    ground: '#CBD5E1',
    groundDark: '#94A3B8',
    desc: 'แรงโน้มถ่วงน้อยกว่าโลกถึง 6 เท่า นักบินอวกาศจึงกระโดดได้สูงมาก!',
  },
  {
    id: 'mars',
    name: 'ดาวอังคาร (Mars)',
    g: 3.72,
    ratio: '0.38x',
    emoji: '🔴',
    skyTop: '#7C2D12',
    skyBot: '#FDBA74',
    ground: '#EA580C',
    groundDark: '#9A3412',
    desc: 'ดาวเคราะห์สีแดง แรงโน้มถ่วงน้อยกว่าโลกเกินครึ่ง',
  },
  {
    id: 'jupiter',
    name: 'ดาวพฤหัสบดี (Jupiter)',
    g: 24.8,
    ratio: '2.53x',
    emoji: '🪐',
    skyTop: '#78350F',
    skyBot: '#FDE68A',
    ground: '#D97706',
    groundDark: '#92400E',
    desc: 'ดาวเคราะห์ที่ใหญ่ที่สุดในระบบสุริยะ แรงโน้มถ่วงมหาศาลกว่าโลก 2.5 เท่า!',
  },
];

const HANGING_OBJECTS = [
  { id: 'apple', name: 'แอปเปิล', mass: 0.5, emoji: '🍎', color: '#EF4444' },
  { id: 'book', name: 'หนังสือวิทย์', mass: 1, emoji: '📘', color: '#2563EB' },
  { id: 'bag', name: 'กระเป๋านักเรียน', mass: 3, emoji: '🎒', color: '#F59E0B' },
  { id: 'bowling', name: 'ลูกโบว์ลิ่ง', mass: 5, emoji: '🎳', color: '#7C3AED' },
];

export default function MagnetsLab() {
  const { completeMission, triggerSound } = useLab();

  const [subMode, setSubMode] = useState('poles'); // 'poles' | 'gravity'

  // === SUB-MODE 1: MAGNETS & FIELD LINES ===
  const [rightFlipped, setRightFlipped] = useState(false); // false: N faces S (attract), true: N faces N (repel)
  const [distance, setDistance] = useState(55); // 16..85
  const [showFilings, setShowFilings] = useState(true);
  const [testedPoles, setTestedPoles] = useState({ attract: false, repel: false });

  // Material tester
  const [activeMatId, setActiveMatId] = useState('nail');
  const [testedMats, setTestedMats] = useState({});

  // === SUB-MODE 2: PLANETARY GRAVITY ===
  const [planetId, setPlanetId] = useState('earth');
  const [objectId, setObjectId] = useState('bag');
  const [visitedPlanets, setVisitedPlanets] = useState({ earth: true });
  const [dropState, setDropState] = useState({ running: false, heightPct: 0, time: 0, done: false });

  const magnetCanvasRef = useRef(null);
  const gravityCanvasRef = useRef(null);
  const dropAnimRef = useRef(null);

  const isAttracting = !rightFlipped;
  const activeMat = MAGNET_MATERIALS.find((m) => m.id === activeMatId) || MAGNET_MATERIALS[0];
  const planet = PLANETS.find((p) => p.id === planetId) || PLANETS[0];
  const hangObj = HANGING_OBJECTS.find((o) => o.id === objectId) || HANGING_OBJECTS[2];
  const weightN = Number((hangObj.mass * planet.g).toFixed(1));

  // Mission m1: tested close attract and close repel
  useEffect(() => {
    if (subMode === 'poles' && distance <= 48) {
      setTestedPoles((prev) => {
        const key = isAttracting ? 'attract' : 'repel';
        if (prev[key]) return prev;
        return { ...prev, [key]: true };
      });
    }
  }, [subMode, distance, isAttracting]);

  useEffect(() => {
    if (testedPoles.attract && testedPoles.repel) {
      completeMission('m1');
    }
  }, [testedPoles, completeMission]);

  // Mission m2: tested 3 magnetic + 2 non-magnetic materials
  const testedMatList = Object.values(testedMats);
  const magCount = testedMatList.filter((m) => m.magnetic).length;
  const nonMagCount = testedMatList.filter((m) => !m.magnetic).length;

  useEffect(() => {
    if (magCount >= 3 && nonMagCount >= 2) {
      completeMission('m2');
    }
  }, [magCount, nonMagCount, completeMission]);

  // Mission m3: checked earth, moon, and jupiter
  useEffect(() => {
    if (visitedPlanets.earth && visitedPlanets.moon && visitedPlanets.jupiter) {
      completeMission('m3');
    }
  }, [visitedPlanets, completeMission]);

  // Cancel drop animation on subMode switch and unmount
  useEffect(() => {
    return () => {
      if (dropAnimRef.current) {
        cancelAnimationFrame(dropAnimRef.current);
        dropAnimRef.current = null;
      }
      setDropState((prev) =>
        prev.running ? { running: false, heightPct: 0, time: 0, done: false } : prev
      );
    };
  }, [subMode]);

  // === DRAW REALISTIC MAGNETIC FIELD CANVAS ===
  useEffect(() => {
    if (subMode !== 'poles') return;
    const canvas = magnetCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cy = H / 2;

    // Realistic ivory lab tabletop backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#FFFDF9');
    bg.addColorStop(1, '#F1ECE1');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const magW = 152;
    const magH = 54;
    const leftMagCx = 205;
    const gapPx = 24 + (distance / 100) * 200;
    const rightMagCx = leftMagCx + magW + gapPx;

    // Pole coordinates for exact dipole magnetic field calculation
    // Left magnet: S at left, N at right
    const poles = [
      { x: leftMagCx - magW * 0.38, y: cy, q: -1 }, // Left S
      { x: leftMagCx + magW * 0.38, y: cy, q: +1 }, // Left N
      { x: rightMagCx - magW * 0.38, y: cy, q: rightFlipped ? +1 : -1 }, // Right facing pole
      { x: rightMagCx + magW * 0.38, y: cy, q: rightFlipped ? -1 : +1 }, // Right outer pole
    ];

    // Draw realistic Iron Filings Vector Field
    if (showFilings) {
      const step = 24;
      for (let gx = 28; gx < W - 20; gx += step) {
        for (let gy = 24; gy < H - 20; gy += step) {
          // Skip inside magnet bodies
          const inLeft =
            gx > leftMagCx - magW / 2 - 8 &&
            gx < leftMagCx + magW / 2 + 8 &&
            gy > cy - magH / 2 - 8 &&
            gy < cy + magH / 2 + 8;
          const inRight =
            gx > rightMagCx - magW / 2 - 8 &&
            gx < rightMagCx + magW / 2 + 8 &&
            gy > cy - magH / 2 - 8 &&
            gy < cy + magH / 2 + 8;
          if (inLeft || inRight) continue;

          let bx = 0;
          let by = 0;
          for (const p of poles) {
            const dx = gx - p.x;
            const dy = gy - p.y;
            const r2 = dx * dx + dy * dy + 120;
            const r3 = Math.pow(r2, 1.5);
            bx += (p.q * dx) / r3;
            by += (p.q * dy) / r3;
          }
          const mag = Math.hypot(bx, by);
          if (mag < 1e-7) continue;
          const ux = bx / mag;
          const uy = by / mag;
          const strength = Math.min(1, mag * 26000);

          // Tiny metallic iron-filing compass needle
          ctx.strokeStyle = `rgba(51, 65, 85, ${0.18 + strength * 0.65})`;
          ctx.lineWidth = 1.6 + strength * 0.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(gx - ux * 7, gy - uy * 7);
          ctx.lineTo(gx + ux * 7, gy + uy * 7);
          ctx.stroke();

          // Small crimson tip pointing in N->S direction
          ctx.fillStyle = `rgba(225, 29, 72, ${0.22 + strength * 0.6})`;
          ctx.beginPath();
          ctx.arc(gx + ux * 6.5, gy + uy * 6.5, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Helper: Draw 3D realistic brushed-metal Bar Magnet
    const drawBarMagnet = (cx, leftPole) => {
      const x0 = cx - magW / 2;
      const y0 = cy - magH / 2;
      const halfW = magW / 2;

      // Soft desk shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.roundRect(x0 + 3, y0 + 7, magW, magH, 10);
      ctx.fill();

      const drawHalf = (hx, poleType, roundLeft) => {
        const grad = ctx.createLinearGradient(hx, y0, hx, y0 + magH);
        if (poleType === 'N') {
          grad.addColorStop(0, '#F87171');
          grad.addColorStop(0.35, '#DC2626');
          grad.addColorStop(1, '#991B1B');
        } else {
          grad.addColorStop(0, '#60A5FA');
          grad.addColorStop(0.35, '#2563EB');
          grad.addColorStop(1, '#1E40AF');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(hx, y0, halfW, magH, roundLeft ? [10, 0, 0, 10] : [0, 10, 10, 0]);
        ctx.fill();

        // Pole letter
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 22px Prompt, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(poleType, hx + halfW / 2, cy + 8);
      };

      drawHalf(x0, leftPole, true);
      drawHalf(x0 + halfW, leftPole === 'N' ? 'S' : 'N', false);

      // Metallic specular top highlight across full magnet
      ctx.fillStyle = 'rgba(255,255,255,0.26)';
      ctx.beginPath();
      ctx.roundRect(x0 + 6, y0 + 5, magW - 12, 9, 5);
      ctx.fill();

      // Center seam & outer bevel
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, y0 + 2);
      ctx.lineTo(cx, y0 + magH - 2);
      ctx.stroke();

      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x0, y0, magW, magH, 10);
      ctx.stroke();
    };

    drawBarMagnet(leftMagCx, 'S');
    drawBarMagnet(rightMagCx, rightFlipped ? 'N' : 'S');

    // Force indicator arrows between magnets
    const midGapX = (leftMagCx + magW / 2 + rightMagCx - magW / 2) / 2;
    const forceStrength = Math.round(Math.max(12, 100 - distance * 0.95));
    const arrowLen = isAttracting
      ? Math.max(8, Math.min((gapPx - 20) / 2, 16 + forceStrength * 0.35))
      : Math.min(gapPx * 0.36, 16 + forceStrength * 0.35);

    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    if (isAttracting) {
      ctx.strokeStyle = '#059669';
      ctx.fillStyle = '#059669';
      // Inward arrows toward midGapX
      [
        [leftMagCx + magW / 2 + 8, leftMagCx + magW / 2 + 8 + arrowLen, 1],
        [rightMagCx - magW / 2 - 8, rightMagCx - magW / 2 - 8 - arrowLen, -1],
      ].forEach(([ax1, ax2, dir]) => {
        ctx.beginPath();
        ctx.moveTo(ax1, cy);
        ctx.lineTo(ax2, cy);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax2, cy);
        ctx.lineTo(ax2 - dir * 9, cy - 6);
        ctx.lineTo(ax2 - dir * 9, cy + 6);
        ctx.closePath();
        ctx.fill();
      });
    } else {
      ctx.strokeStyle = '#E11D48';
      ctx.fillStyle = '#E11D48';
      // Outward repulsion arrows above magnets
      [
        [leftMagCx + 20, leftMagCx - 16 - arrowLen * 0.6, -1],
        [rightMagCx - 20, rightMagCx + 16 + arrowLen * 0.6, 1],
      ].forEach(([ax1, ax2, dir]) => {
        ctx.beginPath();
        ctx.moveTo(ax1, cy - 46);
        ctx.lineTo(ax2, cy - 46);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax2, cy - 46);
        ctx.lineTo(ax2 - dir * 9, cy - 52);
        ctx.lineTo(ax2 - dir * 9, cy - 40);
        ctx.closePath();
        ctx.fill();
      });
    }

    // Center force callout pill
    const pillText = isAttracting
      ? `🧲 แรงดึงดูดเข้าหากัน (ความแรง ${forceStrength}%)`
      : `⚡ แรงผลักออกจากกัน! (ความแรง ${forceStrength}%)`;
    ctx.fillStyle = isAttracting ? '#ECFDF5' : '#FFF1F2';
    ctx.strokeStyle = isAttracting ? '#10B981' : '#F43F5E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(midGapX - 135, 16, 270, 32, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isAttracting ? '#065F46' : '#9F1239';
    ctx.font = 'bold 12.5px Prompt, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pillText, midGapX, 37);
  }, [subMode, rightFlipped, distance, showFilings, isAttracting]);

  // === DRAW PLANETARY SPRING SCALE & GRAVITY DROP TOWER ===
  useEffect(() => {
    if (subMode !== 'gravity') return;
    const canvas = gravityCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const groundY = H - 56;

    // Sky Backdrop
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, planet.skyTop);
    skyGrad.addColorStop(1, planet.skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, groundY);

    // Planet-specific scenic touches
    if (planet.id === 'moon') {
      // Twinkling stars + blue Earth in lunar sky
      ctx.fillStyle = '#FFFFFF';
      [
        [60, 42], [130, 75], [270, 35], [410, 58], [520, 30], [660, 68], [715, 40], [340, 95],
      ].forEach(([sx, sy]) => {
        ctx.beginPath();
        ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
      // Distant Earth
      const earthGrad = ctx.createRadialGradient(640, 65, 5, 645, 70, 26);
      earthGrad.addColorStop(0, '#38BDF8');
      earthGrad.addColorStop(1, '#1D4ED8');
      ctx.fillStyle = earthGrad;
      ctx.beginPath();
      ctx.arc(645, 70, 24, 0, Math.PI * 2);
      ctx.fill();
    } else if (planet.id === 'jupiter') {
      // Atmospheric gas bands
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, 45, W, 22);
      ctx.fillRect(0, 120, W, 30);
      ctx.fillStyle = 'rgba(180,83,9,0.22)';
      ctx.fillRect(0, 82, W, 24);
    }

    // Terrain Ground
    const groundGrad = ctx.createLinearGradient(0, groundY, 0, H);
    groundGrad.addColorStop(0, planet.ground);
    groundGrad.addColorStop(1, planet.groundDark);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY, W, H - groundY);

    // === LEFT: REALISTIC LAB STAND & SPRING SCALE ===
    const standX = 110;
    const hookX = 240;

    // Steel stand base & upright rod
    ctx.fillStyle = '#334155';
    ctx.fillRect(standX - 36, groundY - 12, 90, 12);
    const rodGrad = ctx.createLinearGradient(standX, 0, standX + 12, 0);
    rodGrad.addColorStop(0, '#94A3B8');
    rodGrad.addColorStop(0.5, '#F8FAFC');
    rodGrad.addColorStop(1, '#475569');
    ctx.fillStyle = rodGrad;
    ctx.fillRect(standX, 30, 11, groundY - 40);
    // Horizontal cross-arm
    ctx.fillRect(standX, 34, hookX - standX + 18, 9);

    // Spring Scale Metallic Housing
    const scaleTop = 48;
    const scaleH = 128;
    const bodyGrad = ctx.createLinearGradient(hookX - 28, scaleTop, hookX + 28, scaleTop);
    bodyGrad.addColorStop(0, '#E2E8F0');
    bodyGrad.addColorStop(0.4, '#FFFFFF');
    bodyGrad.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(hookX - 28, scaleTop, 56, scaleH, 10);
    ctx.fill();
    ctx.stroke();

    // Scale inner glass slot
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(hookX - 18, scaleTop + 14, 36, scaleH - 26);

    // Stretch amount proportional to weight (max 130 N -> 82px stretch)
    const stretchRatio = Math.min(1, weightN / 130);
    const pointerY = scaleTop + 22 + stretchRatio * 74;

    // Coiled helical spring inside slot
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(hookX, scaleTop + 14);
    const coils = 8;
    for (let i = 1; i <= coils; i++) {
      const sy = scaleTop + 16 + ((pointerY - (scaleTop + 16)) * i) / coils;
      const sx = hookX + (i % 2 === 0 ? -7 : 7);
      ctx.lineTo(sx, sy);
    }
    ctx.lineTo(hookX, pointerY);
    ctx.stroke();

    // Red Pointer Needle
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(hookX - 17, pointerY - 2, 34, 4);

    // Scale ticks on right side of housing (high-contrast pill readable on dark lunar sky)
    [0, 50, 100].forEach((val) => {
      const ty = scaleTop + 22 + (val / 130) * 74;
      ctx.strokeStyle = planet.id === 'moon' ? '#E2E8F0' : '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(hookX + 24, ty);
      ctx.lineTo(hookX + 29, ty);
      ctx.stroke();

      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.beginPath();
      ctx.roundRect(hookX + 31, ty - 7, 30, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 9.5px Prompt, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${val}N`, hookX + 46, ty + 3);
    });

    // Hanging hook rod extending down (clamped above ground even on Jupiter 5kg)
    const objTopY = Math.min(groundY - 54, scaleTop + scaleH + 12 + stretchRatio * 28);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hookX, scaleTop + scaleH);
    ctx.lineTo(hookX, objTopY);
    ctx.stroke();

    // Hanging Object Card / Weight
    ctx.fillStyle = hangObj.color;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(hookX - 30, objTopY, 60, 48, 12);
    ctx.fill();
    ctx.stroke();
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hangObj.emoji, hookX, objTopY + 31);

    // Digital Newton Readout Badge next to scale
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(hookX + 68, 72, 165, 84, 14);
    ctx.fill();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 11px Prompt, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`มวล (คงที่): ${hangObj.mass} กก.`, hookX + 82, 97);
    ctx.fillStyle = '#FDE047';
    ctx.font = '800 21px Prompt, sans-serif';
    ctx.fillText(`${weightN} N`, hookX + 82, 127);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'bold 11px Prompt, sans-serif';
    ctx.fillText(`แรงโน้มถ่วง g = ${planet.g} m/s²`, hookX + 82, 145);

    // === RIGHT: GRAVITY DROP TOWER (20m) ===
    const towerX = 565;
    const topY = 48;
    const fallSpace = groundY - topY - 22;

    // Height scale rail
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(towerX, topY);
    ctx.lineTo(towerX, groundY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11px Prompt, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('สูง 20 ม.', towerX + 26, topY + 6);
    ctx.fillText('พื้น 0 ม.', towerX + 26, groundY - 4);

    // Falling Ball
    const ballY = topY + (dropState.heightPct / 100) * fallSpace;
    const ballGrad = ctx.createRadialGradient(towerX - 5, ballY - 5, 3, towerX, ballY, 18);
    ballGrad.addColorStop(0, '#FEF08A');
    ballGrad.addColorStop(1, hangObj.color);
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(towerX, ballY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Fall time readout
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.beginPath();
    ctx.roundRect(towerX - 112, groundY + 12, 248, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px Prompt, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      dropState.done
        ? `ตกถึงพื้นใน ${dropState.time.toFixed(2)} วินาที!`
        : dropState.running
        ? `กำลังตก... ${dropState.time.toFixed(2)} วินาที`
        : 'กด "ปล่อยวัตถุ!" เพื่อเทียบความเร็วตก',
      towerX + 12,
      groundY + 32
    );

    // Planet name label on left ground
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 14px Prompt, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${planet.emoji} ${planet.name}`, 24, groundY + 33);
  }, [subMode, planet, hangObj, weightN, dropState]);

  const handleTestMaterial = (mat) => {
    triggerSound(mat.magnetic ? 'success' : 'click');
    setActiveMatId(mat.id);
    setTestedMats((prev) => ({
      ...prev,
      [mat.id]: { name: mat.name, magnetic: mat.magnetic },
    }));
  };

  const handleDropBall = () => {
    if (dropState.running) return;
    if (dropAnimRef.current) cancelAnimationFrame(dropAnimRef.current);
    triggerSound('launch');

    const totalFallHeight = 20; // meters
    const totalDuration = Math.sqrt((2 * totalFallHeight) / planet.g); // real t = sqrt(2h/g)
    const startTime = performance.now();

    setDropState({ running: true, heightPct: 0, time: 0, done: false });

    const step = (now) => {
      const elapsed = (now - startTime) / 1000;
      const t = Math.min(elapsed, totalDuration);
      const fallen = 0.5 * planet.g * t * t;
      const pct = Math.min(100, (fallen / totalFallHeight) * 100);

      if (elapsed >= totalDuration) {
        triggerSound('click');
        setDropState({ running: false, heightPct: 100, time: totalDuration, done: true });
        return;
      }
      setDropState({ running: true, heightPct: pct, time: t, done: false });
      dropAnimRef.current = requestAnimationFrame(step);
    };

    dropAnimRef.current = requestAnimationFrame(step);
  };

  return (
    <div className="space-y-5">
      {/* Sub-mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-card">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              triggerSound('click');
              setSubMode('poles');
            }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
              subMode === 'poles'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/25'
                : 'bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700'
            }`}
          >
            <Magnet className="w-4 h-4" />
            1. ขั้วแม่เหล็ก เส้นแรง & สารแม่เหล็ก (ป.3)
          </button>
          <button
            onClick={() => {
              triggerSound('click');
              setSubMode('gravity');
            }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
              subMode === 'gravity'
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/25'
                : 'bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-700'
            }`}
          >
            <Globe2 className="w-4 h-4" />
            2. เครื่องชั่งสปริง & แรงโน้มถ่วงข้ามดวงดาว (ป.4)
          </button>
        </div>

        {subMode === 'poles' && (
          <button
            onClick={() => {
              triggerSound('click');
              setShowFilings((v) => !v);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
              showFilings
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-slate-50 border-slate-200 text-slate-500'
            }`}
          >
            {showFilings ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            ผงตะไบเหล็ก (เส้นแรง)
          </button>
        )}
      </div>

      {/* === SUB-MODE 1: MAGNETS === */}
      {subMode === 'poles' && (
        <>
          <div className="bg-white rounded-3xl border-2 border-rose-200/80 shadow-lab overflow-hidden">
            <div className="px-5 py-3 bg-rose-50/70 border-b border-rose-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold text-slate-900 text-sm sm:text-base">
                  {isAttracting
                    ? 'ขั้วต่างกัน (N เจอ S) → เกิดแรงดึงดูดเข้าหากัน!'
                    : 'ขั้วเหมือนกัน (N เจอ N) → เกิดแรงผลักออกจากกัน!'}
                </div>
                <div className="text-xs text-slate-600 font-body">
                  สังเกตทิศทางของเข็มผงตะไบเหล็กรอบแท่งแม่เหล็กเมื่อเลื่อนเข้าใกล้หรือกดกลับขั้ว
                </div>
              </div>
              <button
                onClick={() => {
                  triggerSound('switch');
                  setRightFlipped((v) => !v);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm transition active:scale-95"
              >
                <RefreshCw className="w-4 h-4" />
                กลับขั้วแม่เหล็กขวา ({rightFlipped ? 'N-S' : 'S-N'})
              </button>
            </div>

            <div className="p-3 sm:p-4 bg-white">
              <canvas
                ref={magnetCanvasRef}
                width={760}
                height={285}
                className="w-full h-auto rounded-2xl border border-slate-200"
              />
            </div>

            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center gap-4">
              <div className="flex-1 w-full bg-white p-3.5 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-sm font-bold text-slate-800">
                    เลื่อนระยะห่างระหว่างแท่งแม่เหล็ก (ใกล้มาก ↔ ห่างออก)
                  </label>
                  <span className="text-xs font-extrabold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-lg">
                    ระยะห่าง {Math.round(distance / 10 + 1)} ซม.
                  </span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={85}
                  step={1}
                  value={distance}
                  onChange={(e) => setDistance(Number(e.target.value))}
                  className="w-full lab-slider"
                />
              </div>
              <div className="flex items-center gap-2 text-xs shrink-0">
                <span
                  className={`px-2.5 py-1 rounded-full font-bold ${
                    testedPoles.attract ? 'bg-emerald-100 text-emerald-800' : 'bg-white border border-slate-200 text-slate-500'
                  }`}
                >
                  {testedPoles.attract ? '✓' : '○'} ทดลองดูดกัน
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full font-bold ${
                    testedPoles.repel ? 'bg-emerald-100 text-emerald-800' : 'bg-white border border-slate-200 text-slate-500'
                  }`}
                >
                  {testedPoles.repel ? '✓' : '○'} ทดลองผลักกัน
                </span>
              </div>
            </div>
          </div>

          {/* Magnetic Material Tester */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white p-5 rounded-3xl border border-slate-200 shadow-card space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-rose-500" />
                  ทดสอบวัตถุด้วยแม่เหล็ก (สารแม่เหล็ก vs ไม่ใช่สารแม่เหล็ก)
                </h3>
              </div>

              {/* Animated Visual Snap Result Box */}
              <div
                className={`p-4 rounded-2xl border-2 flex items-center justify-between gap-4 transition ${
                  activeMat.magnetic
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="px-3 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-red-600 text-white font-extrabold text-sm shadow-sm">
                    S | N
                  </div>
                  <div className="text-xs font-bold text-slate-500">
                    {activeMat.magnetic ? '🧲 ดูดติดแน่น!' : '— ไม่ดูด —'}
                  </div>
                  <div
                    className={`text-3xl transition-transform duration-300 ${
                      activeMat.magnetic ? '-translate-x-2 scale-110' : 'translate-x-5 opacity-75'
                    }`}
                  >
                    {activeMat.emoji}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-sm text-slate-900">{activeMat.name}</div>
                  <div className="text-xs text-slate-600 font-body">{activeMat.desc}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {MAGNET_MATERIALS.map((mat) => {
                  const tested = testedMats[mat.id];
                  return (
                    <button
                      key={mat.id}
                      onClick={() => handleTestMaterial(mat)}
                      className={`p-3 rounded-2xl border-2 text-left transition ${
                        activeMatId === mat.id
                          ? 'border-rose-500 bg-rose-50 shadow-sm'
                          : 'border-slate-200 bg-slate-50/70 hover:border-rose-300 hover:bg-white'
                      }`}
                    >
                      <div className="text-2xl mb-1">{mat.emoji}</div>
                      <div className="text-xs font-bold text-slate-900 leading-tight">{mat.name}</div>
                      {tested && (
                        <span
                          className={`inline-block mt-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                            tested.magnetic
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {tested.magnetic ? 'สารแม่เหล็ก' : 'ไม่ดูด'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recorded Classification Table */}
            <div className="lg:col-span-5 bg-white p-5 rounded-3xl border border-slate-200 shadow-card">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-slate-900 text-base">ตารางคัดแยกสารแม่เหล็ก</h3>
                <span className="text-xs font-semibold text-slate-500">
                  ดูดติด {magCount}/3 • ไม่ดูด {nonMagCount}/2
                </span>
              </div>

              {testedMatList.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-sm text-slate-500">
                  คลิกเลือกวัสดุทางซ้ายเพื่อทดสอบการดูดของแม่เหล็ก ตารางจะบันทึกผลให้อัตโนมัติครับ
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-100 text-slate-700">
                      <tr>
                        <th className="py-2 px-3 text-left font-bold">วัตถุ</th>
                        <th className="py-2 px-3 text-center font-bold">ผลทดสอบ</th>
                        <th className="py-2 px-3 text-right font-bold">จำแนก</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {testedMatList.map((r) => (
                        <tr key={r.name} className="bg-white">
                          <td className="py-2 px-3 font-medium text-slate-800">{r.name}</td>
                          <td className="py-2 px-3 text-center">
                            {r.magnetic ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                                <CheckCircle2 className="w-3.5 h-3.5" /> ดูดติด
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-slate-500 font-bold">
                                <XCircle className="w-3.5 h-3.5" /> ไม่ดูด
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                                r.magnetic
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {r.magnetic ? 'สารแม่เหล็ก' : 'ไม่ใช่'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* === SUB-MODE 2: PLANETARY GRAVITY === */}
      {subMode === 'gravity' && (
        <div className="bg-white rounded-3xl border-2 border-rose-200/80 shadow-lab overflow-hidden">
          <div className="px-5 py-3 bg-rose-50/70 border-b border-rose-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-slate-900 text-sm sm:text-base">
                {planet.emoji} ชั่ง {hangObj.name} ({hangObj.mass} กก.) บน{planet.name} → น้ำหนัก{' '}
                <span className="text-rose-700">{weightN} นิวตัน (N)</span>
              </div>
              <div className="text-xs text-slate-600 font-body">{planet.desc}</div>
            </div>
            <button
              onClick={handleDropBall}
              disabled={dropState.running}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-400 text-white text-sm font-bold flex items-center gap-1.5 shadow-md shadow-rose-600/20 active:scale-95 transition"
            >
              <Play className="w-4 h-4 fill-current" />
              ปล่อยวัตถุทดสอบการตก!
            </button>
          </div>

          <div className="p-3 sm:p-4 bg-slate-900">
            <canvas
              ref={gravityCanvasRef}
              width={760}
              height={325}
              className="w-full h-auto rounded-2xl"
            />
          </div>

          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 space-y-4">
            {/* Planet Selector */}
            <div>
              <div className="text-xs font-bold text-slate-600 mb-2">
                เลือกดวงดาวเพื่อเปรียบเทียบแรงโน้มถ่วงและน้ำหนัก:
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {PLANETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      triggerSound('click');
                      if (dropAnimRef.current) cancelAnimationFrame(dropAnimRef.current);
                      setDropState({ running: false, heightPct: 0, time: 0, done: false });
                      setPlanetId(p.id);
                      setVisitedPlanets((prev) => ({ ...prev, [p.id]: true }));
                    }}
                    className={`p-3 rounded-2xl border-2 text-left transition ${
                      planetId === p.id
                        ? 'border-rose-500 bg-white shadow-sm'
                        : 'border-slate-200 bg-white/70 hover:border-rose-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-2xl">{p.emoji}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {p.ratio}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900">{p.name}</div>
                    <div className="text-[11px] text-rose-700 font-bold mt-0.5">
                      g = {p.g} m/s²
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Object Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {HANGING_OBJECTS.map((obj) => (
                <button
                  key={obj.id}
                  onClick={() => {
                    triggerSound('click');
                    setObjectId(obj.id);
                  }}
                  className={`p-3 rounded-2xl border-2 flex items-center gap-2.5 transition ${
                    objectId === obj.id
                      ? 'border-sky-500 bg-sky-50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-sky-300'
                  }`}
                >
                  <span className="text-2xl">{obj.emoji}</span>
                  <div className="text-left">
                    <div className="text-xs font-bold text-slate-900">{obj.name}</div>
                    <div className="text-[11px] font-semibold text-slate-500">มวล {obj.mass} กก.</div>
                  </div>
                </button>
              ))}
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2 font-body">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>ข้อควรจำสำคัญ (ป.4):</strong> มวล ({hangObj.mass} กก.) เท่าเดิมทุกดวงดาว แต่น้ำหนัก (N) = มวล × แรงโน้มถ่วง จึงเปลี่ยนไปตามดาวที่อยู่!
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
