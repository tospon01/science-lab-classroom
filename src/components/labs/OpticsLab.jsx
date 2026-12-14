import React, { useEffect, useRef, useState } from 'react';
import { Sun, Sparkles, Eye, EyeOff, Info, RotateCcw } from 'lucide-react';
import { useLab } from '../../context/LabContext';

const MEDIA_OPTIONS = [
  {
    id: 'transparent',
    name: 'แผ่นกระจกใส',
    category: 'ตัวกลางโปร่งใส',
    passPct: 96,
    emoji: '🪟',
    desc: 'แสงผ่านได้เกือบทั้งหมด มองเห็นวัตถุด้านหลังชัดเจน ไม่เกิดเงาทึบ',
    badgeClass: 'bg-cyan-100 text-cyan-800',
  },
  {
    id: 'translucent',
    name: 'แผ่นกระดาษไข',
    category: 'ตัวกลางโปร่งแสง',
    passPct: 48,
    emoji: '📄',
    desc: 'แสงผ่านได้เพียงบางส่วน มองเห็นไม่ชัดเจน เกิดเงาจางๆ บนฉาก',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
  {
    id: 'opaque',
    name: 'ลูกบอลไม้ทึบแสง',
    category: 'วัตถุทึบแสง',
    passPct: 0,
    emoji: '🟤',
    desc: 'แสงไม่สามารถทะลุผ่านได้เลย ทำให้เกิดเงามืดและเงามัวชัดเจนบนฉาก',
    badgeClass: 'bg-slate-200 text-slate-800',
  },
];

const OPTICAL_DEVICES = [
  {
    id: 'mirror',
    name: 'กระจกเงาราบ',
    subtitle: 'กฎการสะท้อนของแสง',
    emoji: '🪞',
    desc: 'เมื่อลำแสงตกกระทบกระจกเงาราบ มุมตกกระทบจะเท่ากับมุมสะท้อนเสมอ',
  },
  {
    id: 'convex',
    name: 'เลนส์นูน',
    subtitle: 'รวมแสงที่จุดโฟกัส',
    emoji: '🔍',
    desc: 'เลนส์นูนมีตรงกลางหนากว่าขอบ ทำหน้าที่หักเหและรวมลำแสงขนานให้มาตัดกันที่ "จุดโฟกัส"',
  },
  {
    id: 'concave',
    name: 'เลนส์เว้า',
    subtitle: 'กระจายแสงออก',
    emoji: '👓',
    desc: 'เลนส์เว้ามีตรงกลางบางกว่าขอบ ทำหน้าที่กระจายลำแสงขนานให้ถ่างออกจากกัน',
  },
  {
    id: 'prism',
    name: 'ปริซึมสามเหลี่ยม',
    subtitle: 'กระจายแสงขาวเป็น 7 สี',
    emoji: '🌈',
    desc: 'ปริซึมกระจายแสงขาวออกเป็นสเปกตรัมสีรุ้ง 7 สี (แดง แสด เหลือง เขียว น้ำเงิน คราม ม่วง)',
  },
];

const RAINBOW_SPECTRUM = [
  { name: 'แดง', color: '#EF4444', n: 1.30 },
  { name: 'แสด', color: '#F97316', n: 1.35 },
  { name: 'เหลือง', color: '#FACC15', n: 1.40 },
  { name: 'เขียว', color: '#22C55E', n: 1.45 },
  { name: 'น้ำเงิน', color: '#3B82F6', n: 1.50 },
  { name: 'คราม', color: '#6366F1', n: 1.55 },
  { name: 'ม่วง', color: '#A855F7', n: 1.60 },
];

export default function OpticsLab() {
  const { completeMission, triggerSound } = useLab();

  const [subMode, setSubMode] = useState('shadow'); // 'shadow' | 'rays'

  // === SHADOW THEATER STATE ===
  const [mediumId, setMediumId] = useState('opaque');
  const [lampType, setLampType] = useState('extended'); // 'point' | 'extended'
  const [objectPos, setObjectPos] = useState(64); // 25..78 (% distance from lamp to screen)
  const [showRays, setShowRays] = useState(true);
  const [visitedMedia, setVisitedMedia] = useState({ opaque: true });

  // === RAY OPTICS STATE ===
  const [deviceId, setDeviceId] = useState('prism'); // 'mirror' | 'convex' | 'concave' | 'prism'
  const [incidentAngle, setIncidentAngle] = useState(40); // 10..70 degrees for mirror
  const [focalSlider, setFocalSlider] = useState(145); // 95..200 px focal length for lenses
  const [usedPrism, setUsedPrism] = useState(false);
  const [usedMirror45, setUsedMirror45] = useState(false);

  const shadowCanvasRef = useRef(null);
  const raysCanvasRef = useRef(null);

  const currentMedium = MEDIA_OPTIONS.find((m) => m.id === mediumId) || MEDIA_OPTIONS[2];
  const currentDevice = OPTICAL_DEVICES.find((d) => d.id === deviceId) || OPTICAL_DEVICES[0];

  // Geometry metrics for Shadow Theater
  const lampX = 95;
  const screenX = 560;
  const objX = lampX + ((screenX - lampX) * objectPos) / 100;
  const objRadius = 32;
  const lampHalfH = lampType === 'extended' ? 24 : 0;
  const distLampObj = objX - lampX;
  const distLampScreen = screenX - lampX;
  const shadowScale = Number((distLampScreen / distLampObj).toFixed(2));

  // Mission checks
  useEffect(() => {
    if (visitedMedia.transparent && visitedMedia.translucent && visitedMedia.opaque) {
      completeMission('o1');
    }
  }, [visitedMedia, completeMission]);

  useEffect(() => {
    if (subMode === 'shadow' && mediumId === 'opaque' && lampType === 'extended' && shadowScale >= 1.8) {
      completeMission('o2');
    }
  }, [subMode, mediumId, lampType, shadowScale, completeMission]);

  useEffect(() => {
    if (subMode === 'rays' && deviceId === 'prism') {
      setUsedPrism(true);
    }
    if (subMode === 'rays' && deviceId === 'mirror' && incidentAngle === 45) {
      setUsedMirror45(true);
    }
  }, [subMode, deviceId, incidentAngle]);

  useEffect(() => {
    if (usedPrism && usedMirror45) {
      completeMission('o3');
    }
  }, [usedPrism, usedMirror45, completeMission]);

  // === DRAW SHADOW THEATER CANVAS ===
  useEffect(() => {
    if (subMode !== 'shadow') return;
    const canvas = shadowCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cy = H / 2;

    // Dark lab theater background
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, W, H);

    // Subtle bench floor
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, H - 46, W, 46);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H - 46);
    ctx.lineTo(W, H - 46);
    ctx.stroke();

    // Screen vertical bounds (above floor y=264)
    const screenTop = 24;
    const screenBot = H - 52; // 258

    // Exact unclamped geometry for Umbra & Penumbra on screen plane
    const ratio = distLampScreen / distLampObj;
    const penumbraHalfH = objRadius * ratio + lampHalfH * (ratio - 1);
    const umbraHalfH = Math.max(0, objRadius * ratio - lampHalfH * (ratio - 1));

    // Clip light cone, shadow cones, and ray trace lines cleanly to screen height [24, 258]
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, screenTop, screenX + 2, screenBot - screenTop);
    ctx.clip();

    // Light cone from lamp to screen
    const coneGrad = ctx.createLinearGradient(lampX, cy, screenX, cy);
    coneGrad.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    coneGrad.addColorStop(1, 'rgba(254, 240, 138, 0.14)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(lampX, cy - lampHalfH);
    ctx.lineTo(screenX, screenTop);
    ctx.lineTo(screenX, screenBot);
    ctx.lineTo(lampX, cy + lampHalfH);
    ctx.closePath();
    ctx.fill();

    // Shadow zone behind object
    if (mediumId === 'opaque' || mediumId === 'translucent') {
      const shadowAlpha = mediumId === 'opaque' ? 0.88 : 0.36;
      const penAlpha = mediumId === 'opaque' ? 0.42 : 0.16;

      // Penumbra cone
      if (lampType === 'extended') {
        ctx.fillStyle = `rgba(15, 23, 42, ${penAlpha})`;
        ctx.beginPath();
        ctx.moveTo(objX, cy - objRadius);
        ctx.lineTo(screenX, cy - penumbraHalfH);
        ctx.lineTo(screenX, cy + penumbraHalfH);
        ctx.lineTo(objX, cy + objRadius);
        ctx.closePath();
        ctx.fill();
      }

      // Umbra cone
      ctx.fillStyle = `rgba(2, 6, 23, ${shadowAlpha})`;
      ctx.beginPath();
      ctx.moveTo(objX, cy - objRadius);
      ctx.lineTo(screenX, cy - umbraHalfH);
      ctx.lineTo(screenX, cy + umbraHalfH);
      ctx.lineTo(objX, cy + objRadius);
      ctx.closePath();
      ctx.fill();
    }

    // Ray trace lines (hidden on transparent glass which casts no shadow)
    if (showRays && mediumId !== 'transparent') {
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 1.6;
      // Outer tangent penumbra / boundary rays (exact tangents grazing object edges)
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.beginPath();
      ctx.moveTo(lampX, cy + lampHalfH);
      ctx.lineTo(screenX, cy - penumbraHalfH);
      ctx.moveTo(lampX, cy - lampHalfH);
      ctx.lineTo(screenX, cy + penumbraHalfH);
      ctx.stroke();

      // Inner umbra rays (for extended lamp)
      if (lampType === 'extended') {
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.75)';
        ctx.beginPath();
        ctx.moveTo(lampX, cy - lampHalfH);
        ctx.lineTo(screenX, cy - umbraHalfH);
        ctx.moveTo(lampX, cy + lampHalfH);
        ctx.lineTo(screenX, cy + umbraHalfH);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    ctx.restore();

    // Draw Realistic Metallic Studio Flashlight / Lamp
    const torchGrad = ctx.createLinearGradient(lampX - 58, cy - 22, lampX - 58, cy + 22);
    torchGrad.addColorStop(0, '#94A3B8');
    torchGrad.addColorStop(0.3, '#475569');
    torchGrad.addColorStop(0.75, '#1E293B');
    torchGrad.addColorStop(1, '#334155');
    ctx.fillStyle = torchGrad;
    ctx.beginPath();
    ctx.roundRect(lampX - 60, cy - 21, 50, 42, 8);
    ctx.fill();
    // Rubber grip ridges
    ctx.fillStyle = 'rgba(15,23,42,0.5)';
    for (let gx = lampX - 50; gx <= lampX - 24; gx += 7) {
      ctx.fillRect(gx, cy - 15, 3, 30);
    }
    // Chrome flared reflector bezel
    const bezelGrad = ctx.createLinearGradient(lampX - 10, cy - 28, lampX - 10, cy + 28);
    bezelGrad.addColorStop(0, '#F8FAFC');
    bezelGrad.addColorStop(0.45, '#94A3B8');
    bezelGrad.addColorStop(1, '#475569');
    ctx.fillStyle = bezelGrad;
    ctx.beginPath();
    ctx.moveTo(lampX - 10, cy - 21);
    ctx.lineTo(lampX + 4, cy - lampHalfH - 7);
    ctx.lineTo(lampX + 4, cy + lampHalfH + 7);
    ctx.lineTo(lampX - 10, cy + 21);
    ctx.closePath();
    ctx.fill();

    // Glowing Glass Emitter Lens
    ctx.fillStyle = '#FEF08A';
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.roundRect(lampX - 1, cy - Math.max(6, lampHalfH), 8, Math.max(12, lampHalfH * 2), 4);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Stand for lamp
    ctx.fillStyle = '#64748B';
    ctx.fillRect(lampX - 38, cy + 22, 8, H - 46 - (cy + 22));

    // Draw Object / Medium on stand
    ctx.fillStyle = '#64748B';
    ctx.fillRect(objX - 4, cy + objRadius, 8, H - 46 - (cy + objRadius));

    if (mediumId === 'transparent') {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(objX - 8, cy - objRadius, 16, objRadius * 2, 4);
      ctx.fill();
      ctx.stroke();
    } else if (mediumId === 'translucent') {
      ctx.fillStyle = 'rgba(254, 243, 199, 0.65)';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(objX - 8, cy - objRadius, 16, objRadius * 2, 4);
      ctx.fill();
      ctx.stroke();
    } else {
      const ballGrad = ctx.createRadialGradient(objX - 8, cy - 8, 4, objX, cy, objRadius);
      ballGrad.addColorStop(0, '#D97706');
      ballGrad.addColorStop(1, '#78350F');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(objX, cy, objRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Draw Projection Screen Strip
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(screenX, screenTop, 12, screenBot - screenTop);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.strokeRect(screenX, screenTop, 12, screenBot - screenTop);

    // Paint shadow marks clamped strictly inside screen bounds [24, 258]
    if (mediumId !== 'transparent') {
      if (lampType === 'extended') {
        const pTop = Math.max(screenTop, cy - penumbraHalfH);
        const pBot = Math.min(screenBot, cy + penumbraHalfH);
        ctx.fillStyle = mediumId === 'opaque' ? 'rgba(100,116,139,0.7)' : 'rgba(148,163,184,0.35)';
        ctx.fillRect(screenX, pTop, 12, Math.max(0, pBot - pTop));
      }
      if (umbraHalfH > 0) {
        const uTop = Math.max(screenTop, cy - umbraHalfH);
        const uBot = Math.min(screenBot, cy + umbraHalfH);
        ctx.fillStyle = mediumId === 'opaque' ? '#020617' : 'rgba(71,85,105,0.45)';
        ctx.fillRect(screenX, uTop, 12, Math.max(0, uBot - uTop));
      }
    }

    // === INSET PREVIEW PANEL: Front View of Screen ===
    const boxX = 592;
    const boxY = 38;
    const boxW = 150;
    const boxH = 228;

    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 12px Prompt, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ภาพบนฉากรับแสง', boxX + boxW / 2, boxY + 24);

    // Circular screen viewport
    const vpCx = boxX + boxW / 2;
    const vpCy = boxY + 114;
    const vpR = 60;

    ctx.save();
    ctx.beginPath();
    ctx.arc(vpCx, vpCy, vpR, 0, Math.PI * 2);
    ctx.clip();

    // Lit screen color
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(vpCx - vpR, vpCy - vpR, vpR * 2, vpR * 2);

    const previewScale = 0.45;
    if (mediumId === 'opaque') {
      if (lampType === 'extended') {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.55)';
        ctx.beginPath();
        ctx.arc(vpCx, vpCy, Math.min(vpR + 6, penumbraHalfH * previewScale), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#020617';
      ctx.beginPath();
      ctx.arc(vpCx, vpCy, Math.min(vpR + 4, umbraHalfH * previewScale), 0, Math.PI * 2);
      ctx.fill();
    } else if (mediumId === 'translucent') {
      ctx.fillStyle = 'rgba(71, 85, 105, 0.35)';
      ctx.beginPath();
      ctx.arc(vpCx, vpCy, Math.min(vpR, penumbraHalfH * previewScale), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(vpCx, vpCy, vpR, 0, Math.PI * 2);
    ctx.stroke();

    // Legend under preview
    ctx.fillStyle = '#CBD5E1';
    ctx.font = 'bold 11px Prompt, sans-serif';
    ctx.fillText(
      mediumId === 'transparent'
        ? 'แสงผ่านหมด ไม่มีเงา'
        : mediumId === 'translucent'
        ? 'เงาจาง (แสงผ่านบางส่วน)'
        : lampType === 'extended'
        ? 'เงามืด + เงามัวรอบนอก'
        : 'เงามืดคมชัด',
      vpCx,
      boxY + 196
    );
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 11.5px Prompt, sans-serif';
    ctx.fillText(
      mediumId === 'transparent' ? 'แสงทะลุผ่านได้เกือบหมด' : `อัตราขยายเงา ~${shadowScale}x`,
      vpCx,
      boxY + 214
    );

    // Bottom labels
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 12px Prompt, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ไฟฉาย', lampX - 24, H - 18);
    ctx.fillText(currentMedium.name, objX, H - 18);
    ctx.fillText('ฉากรับแสง', screenX + 6, H - 18);
  }, [subMode, mediumId, lampType, objectPos, showRays, currentMedium.name, distLampObj, distLampScreen, lampHalfH, objX, shadowScale]);

  // === DRAW RAY OPTICS CANVAS ===
  useEffect(() => {
    if (subMode !== 'rays') return;
    const canvas = raysCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cy = H / 2;

    // Dark optical bench
    ctx.fillStyle = '#0B1120';
    ctx.fillRect(0, 0, W, H);

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    if (deviceId === 'mirror') {
      const mx = W / 2;
      const my = H - 62;

      // Mirror surface
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(mx - 230, my, 460, 10);
      ctx.fillStyle = '#334155';
      ctx.fillRect(mx - 230, my + 10, 460, 10);

      // Protractor semicircle
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx, my, 125, Math.PI, 0);
      ctx.stroke();

      // Angle tick marks every 15 degrees
      ctx.fillStyle = '#94A3B8';
      ctx.font = '10px Prompt, sans-serif';
      ctx.textAlign = 'center';
      for (let deg = -75; deg <= 75; deg += 15) {
        const rad = ((deg - 90) * Math.PI) / 180;
        const x1 = mx + Math.cos(rad) * 118;
        const y1 = my + Math.sin(rad) * 118;
        const x2 = mx + Math.cos(rad) * 127;
        const y2 = my + Math.sin(rad) * 127;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        if (deg % 30 === 0 && deg !== 0) {
          ctx.fillText(`${Math.abs(deg)}°`, mx + Math.cos(rad) * 140, my + Math.sin(rad) * 140 + 3);
        }
      }

      // Dashed Normal Line
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx, 34);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'bold 12px Prompt, sans-serif';
      ctx.fillText('เส้นแนวฉาก (0°)', mx, 24);

      const rad = (incidentAngle * Math.PI) / 180;
      const rayLen = 225;
      const inX = mx - Math.sin(rad) * rayLen;
      const inY = my - Math.cos(rad) * rayLen;
      const outX = mx + Math.sin(rad) * rayLen;
      const outY = my - Math.cos(rad) * rayLen;

      // Angle arcs
      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.arc(mx, my, 74, -Math.PI / 2 - rad, -Math.PI / 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.arc(mx, my, 74, -Math.PI / 2, -Math.PI / 2 + rad);
      ctx.closePath();
      ctx.fill();

      // Incoming Ray
      ctx.strokeStyle = '#FACC15';
      ctx.shadowColor = '#FACC15';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(inX, inY);
      ctx.lineTo(mx, my);
      ctx.stroke();

      // Reflected Ray
      ctx.strokeStyle = '#34D399';
      ctx.shadowColor = '#34D399';
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(outX, outY);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Laser pointer housing
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(inX, inY, 10, 0, Math.PI * 2);
      ctx.fill();

      // Angle labels
      ctx.fillStyle = '#FDE047';
      ctx.font = 'bold 13px Prompt, sans-serif';
      ctx.fillText(`มุมตกกระทบ = ${incidentAngle}°`, mx - 135, my - 165);
      ctx.fillStyle = '#6EE7B7';
      ctx.fillText(`มุมสะท้อน = ${incidentAngle}°`, mx + 135, my - 165);

      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 12px Prompt, sans-serif';
      ctx.fillText('กระจกเงาราบ', mx, my + 38);
    }

    if (deviceId === 'convex' || deviceId === 'concave') {
      const lx = 335;
      const lensH = 190;
      const isConvex = deviceId === 'convex';

      // Optical axis
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(30, cy);
      ctx.lineTo(W - 30, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Glass Lens
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (isConvex) {
        ctx.moveTo(lx, cy - lensH / 2);
        ctx.quadraticCurveTo(lx + 42, cy, lx, cy + lensH / 2);
        ctx.quadraticCurveTo(lx - 42, cy, lx, cy - lensH / 2);
      } else {
        ctx.moveTo(lx - 24, cy - lensH / 2);
        ctx.lineTo(lx + 24, cy - lensH / 2);
        ctx.quadraticCurveTo(lx + 4, cy, lx + 24, cy + lensH / 2);
        ctx.lineTo(lx - 24, cy + lensH / 2);
        ctx.quadraticCurveTo(lx - 4, cy, lx - 24, cy - lensH / 2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Focal Point marker
      const fx = isConvex ? lx + focalSlider : lx - focalSlider;
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(fx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDA4AF';
      ctx.font = 'bold 12px Prompt, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isConvex ? 'จุดโฟกัสจริง (F)' : 'จุดโฟกัสเสมือน (F)', fx, cy + 24);

      // 3 Parallel Rays
      const rayOffsets = [-62, 0, 62];
      rayOffsets.forEach((dy) => {
        const y0 = cy + dy;

        // Laser source dot
        ctx.fillStyle = '#64748B';
        ctx.fillRect(36, y0 - 6, 26, 12);

        // Incoming parallel beam
        ctx.strokeStyle = '#FACC15';
        ctx.shadowColor = '#FACC15';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(62, y0);
        ctx.lineTo(lx, y0);
        ctx.stroke();

        // Outgoing refracted beam
        ctx.beginPath();
        ctx.moveTo(lx, y0);
        if (isConvex) {
          // Passes through (lx + focalSlider, cy)
          const slope = (cy - y0) / focalSlider;
          const endX = W - 26;
          const endY = y0 + slope * (endX - lx);
          ctx.lineTo(endX, endY);
        } else {
          // Diverges as if coming from (lx - focalSlider, cy)
          const slope = (y0 - cy) / focalSlider;
          const endX = W - 26;
          const endY = y0 + slope * (endX - lx);
          ctx.lineTo(endX, endY);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Virtual traceback dashed line for concave lens
        if (!isConvex && dy !== 0) {
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(lx, y0);
          ctx.lineTo(fx, cy);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      });

      ctx.fillStyle = '#BAE6FD';
      ctx.font = 'bold 13px Prompt, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isConvex ? 'เลนส์นูน (รวมแสง)' : 'เลนส์เว้า (กระจายแสง)', lx, H - 22);
    }

    if (deviceId === 'prism') {
      // Triangular glass prism (apex up, base down)
      const pTop = { x: 310, y: 54 };
      const pLeft = { x: 215, y: 236 };
      const pRight = { x: 405, y: 236 };

      // Exact entry point on left face pTop -> pLeft (t = 0.40)
      const leftFaceDx = pLeft.x - pTop.x; // -95
      const leftFaceDy = pLeft.y - pTop.y; // +182
      const tHit = 0.4;
      const hitLeft = {
        x: pTop.x + leftFaceDx * tHit,
        y: pTop.y + leftFaceDy * tHit,
      };

      // White incoming beam angled upward from bottom-left to hitLeft
      const srcX = 45;
      const srcY = 200;
      ctx.strokeStyle = '#FFFFFF';
      ctx.shadowColor = '#FFFFFF';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(srcX, srcY);
      ctx.lineTo(hitLeft.x, hitLeft.y);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // White light source lamp
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.roundRect(22, 185, 36, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#CBD5E1';
      ctx.font = 'bold 11.5px Prompt, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('แสงขาว', 42, 233);

      // Prism glass body
      const prismGrad = ctx.createLinearGradient(pLeft.x, pTop.y, pRight.x, pRight.y);
      prismGrad.addColorStop(0, 'rgba(224, 242, 254, 0.32)');
      prismGrad.addColorStop(1, 'rgba(186, 230, 253, 0.14)');
      ctx.fillStyle = prismGrad;
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pRight.x, pRight.y);
      ctx.lineTo(pLeft.x, pLeft.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right screen to catch 7 colors
      const screenXPos = 655;
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(screenXPos, 74, 10, 212);

      // Exact Snell's law refraction at both faces (bending downward toward base at each interface)
      const rightFaceDx = pRight.x - pTop.x; // +95
      const rightFaceDy = pRight.y - pTop.y; // +182
      const leftInwardNormalAngle = Math.atan2(Math.abs(leftFaceDx), leftFaceDy); // +27.56 deg
      const rightOutwardNormalAngle = -Math.atan2(rightFaceDx, rightFaceDy); // -27.56 deg
      const thetaIn = Math.atan2(hitLeft.y - srcY, hitLeft.x - srcX);
      const i1 = leftInwardNormalAngle - thetaIn; // incidence angle on left face

      RAINBOW_SPECTRUM.forEach((band) => {
        // 1) Air -> Glass refraction on left face (bends toward normal / downward toward base)
        const r1 = Math.asin(Math.sin(i1) / band.n);
        const thetaInt = leftInwardNormalAngle - r1;
        const dirX = Math.cos(thetaInt);
        const dirY = Math.sin(thetaInt);

        // 2) Exact intersection of internal ray with right face pTop -> pRight
        const denom = dirX * rightFaceDy - dirY * rightFaceDx;
        const tRight = ((hitLeft.x - pTop.x) * dirY - (hitLeft.y - pTop.y) * dirX) / (-denom);
        const exitX = pTop.x + rightFaceDx * tRight;
        const exitY = pTop.y + rightFaceDy * tRight;

        // 3) Glass -> Air refraction on right face (bends away from normal / further downward toward base)
        const i2 = thetaInt - rightOutwardNormalAngle;
        const sinR2 = Math.min(0.98, Math.max(-0.98, band.n * Math.sin(i2)));
        const r2 = Math.asin(sinR2);
        const thetaOut = rightOutwardNormalAngle + r2;
        const targetY = exitY + (screenXPos - exitX) * Math.tan(thetaOut);

        // Internal refracted ray
        ctx.strokeStyle = band.color;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(hitLeft.x, hitLeft.y);
        ctx.lineTo(exitX, exitY);
        ctx.stroke();

        // External dispersed spectrum beam
        ctx.globalAlpha = 0.94;
        ctx.shadowColor = band.color;
        ctx.shadowBlur = 7;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(exitX, exitY);
        ctx.lineTo(screenXPos, targetY);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Color name label right of screen
        ctx.globalAlpha = 1;
        ctx.fillStyle = band.color;
        ctx.font = 'bold 12px Prompt, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(band.name, screenXPos + 18, targetY + 4);
      });

      ctx.fillStyle = '#BAE6FD';
      ctx.font = 'bold 13px Prompt, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ปริซึมสามเหลี่ยม (แยกแสงขาวเป็น 7 สี)', 310, 272);
    }
  }, [subMode, deviceId, incidentAngle, focalSlider]);

  return (
    <div className="space-y-5">
      {/* Sub-mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-card">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              triggerSound('click');
              setSubMode('shadow');
            }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
              subMode === 'shadow'
                ? 'bg-violet-600 text-white shadow-md shadow-violet-600/25'
                : 'bg-slate-100 text-slate-700 hover:bg-violet-50 hover:text-violet-700'
            }`}
          >
            <Sun className="w-4 h-4" />
            1. โรงละครแสง เงา & ตัวกลางของแสง
          </button>
          <button
            onClick={() => {
              triggerSound('click');
              setSubMode('rays');
            }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
              subMode === 'rays'
                ? 'bg-violet-600 text-white shadow-md shadow-violet-600/25'
                : 'bg-slate-100 text-slate-700 hover:bg-violet-50 hover:text-violet-700'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            2. ลำแสง กระจก เลนส์ & ปริซึมสีรุ้ง
          </button>
        </div>

        {subMode === 'shadow' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                triggerSound('click');
                setShowRays((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
                showRays
                  ? 'bg-violet-50 border-violet-200 text-violet-700'
                  : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              {showRays ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              เส้นรังสีแสง
            </button>
            <button
              onClick={() => {
                triggerSound('click');
                setObjectPos(64);
                setLampType('extended');
                setMediumId('opaque');
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> รีเซ็ต
            </button>
          </div>
        )}
      </div>

      {/* === SUB-MODE 1: SHADOW & MEDIA THEATER === */}
      {subMode === 'shadow' && (
        <div className="bg-white rounded-3xl border-2 border-violet-200/80 shadow-lab overflow-hidden">
          <div className="px-5 py-3 bg-violet-50/70 border-b border-violet-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                <span>{currentMedium.name}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${currentMedium.badgeClass}`}>
                  {currentMedium.category}
                </span>
              </div>
              <div className="text-xs text-slate-600 font-body mt-0.5">{currentMedium.desc}</div>
            </div>
            <div className="text-xs font-bold bg-white px-3 py-1.5 rounded-xl border border-violet-200 text-violet-800">
              แสงผ่านได้: {currentMedium.passPct}%
              {mediumId !== 'transparent' ? ` • อัตราขยายเงา ${shadowScale}x` : ' • ไม่เกิดเงา'}
            </div>
          </div>

          <div className="p-3 sm:p-4 bg-slate-900">
            <canvas
              ref={shadowCanvasRef}
              width={760}
              height={310}
              className="w-full h-auto rounded-2xl"
            />
          </div>

          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 space-y-4">
            {/* Medium Selector */}
            <div>
              <div className="text-xs font-bold text-slate-600 mb-2">
                เลือกวัตถุ / ตัวกลางที่นำมากั้นแสง (สำรวจให้ครบทั้ง 3 ชนิด):
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {MEDIA_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      triggerSound('click');
                      setMediumId(m.id);
                      setVisitedMedia((prev) => ({ ...prev, [m.id]: true }));
                    }}
                    className={`p-3.5 rounded-2xl border-2 text-left transition ${
                      mediumId === m.id
                        ? 'border-violet-500 bg-white shadow-sm'
                        : 'border-slate-200 bg-white/70 hover:border-violet-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xl">{m.emoji}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${m.badgeClass}`}>
                        {m.category}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900">{m.name}</div>
                    <div className="text-[11px] text-slate-500 font-body mt-0.5">{m.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Position Slider + Lamp Size Toggle */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-slate-800">
                    เลื่อนตำแหน่งวัตถุ (ใกล้ไฟฉาย ↔ ใกล้ฉาก)
                  </label>
                  <span className="text-xs font-extrabold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg">
                    {mediumId === 'transparent' ? 'ไม่เกิดเงา (โปร่งใส)' : `เงาใหญ่ ${shadowScale} เท่า`}
                  </span>
                </div>
                <input
                  type="range"
                  min={26}
                  max={78}
                  step={1}
                  value={objectPos}
                  onChange={(e) => setObjectPos(Number(e.target.value))}
                  className="w-full lab-slider lab-slider-violet"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>ใกล้ไฟฉาย (เงาใหญ่)</span>
                  <span>กึ่งกลาง</span>
                  <span>ใกล้ฉาก (เงาเล็กชัด)</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200">
                <div className="text-sm font-bold text-slate-800 mb-2">
                  ขนาดแหล่งกำเนิดแสง (ทดสอบเงามืด vs เงามัว)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      triggerSound('click');
                      setLampType('point');
                    }}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                      lampType === 'point'
                        ? 'bg-violet-600 border-violet-700 text-white shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-violet-50'
                    }`}
                  >
                    🔦 แสงแบบจุด (เงามืดล้วน)
                  </button>
                  <button
                    onClick={() => {
                      triggerSound('click');
                      setLampType('extended');
                    }}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                      lampType === 'extended'
                        ? 'bg-violet-600 border-violet-700 text-white shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-violet-50'
                    }`}
                  >
                    💡 หลอดไฟกว้าง (เงามืด + เงามัว)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === SUB-MODE 2: RAY OPTICS BENCH === */}
      {subMode === 'rays' && (
        <div className="bg-white rounded-3xl border-2 border-violet-200/80 shadow-lab overflow-hidden">
          <div className="px-5 py-3 bg-violet-50/70 border-b border-violet-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-slate-900 text-sm sm:text-base">
                {currentDevice.emoji} {currentDevice.name} — {currentDevice.subtitle}
              </div>
              <div className="text-xs text-slate-600 font-body">{currentDevice.desc}</div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-full font-bold ${
                  usedPrism ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-slate-500 border border-slate-200'
                }`}
              >
                {usedPrism ? '✓' : '○'} ทดลองปริซึมสีรุ้ง
              </span>
              <span
                className={`px-2.5 py-1 rounded-full font-bold ${
                  usedMirror45 ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-slate-500 border border-slate-200'
                }`}
              >
                {usedMirror45 ? '✓' : '○'} วัดมุมสะท้อน 45°
              </span>
            </div>
          </div>

          <div className="p-3 sm:p-4 bg-slate-950">
            <canvas
              ref={raysCanvasRef}
              width={760}
              height={315}
              className="w-full h-auto rounded-2xl"
            />
          </div>

          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 space-y-4">
            {/* Optical Device Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {OPTICAL_DEVICES.map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    triggerSound('click');
                    setDeviceId(d.id);
                  }}
                  className={`p-3 rounded-2xl border-2 text-left transition ${
                    deviceId === d.id
                      ? 'border-violet-500 bg-white shadow-sm'
                      : 'border-slate-200 bg-white/70 hover:border-violet-300'
                  }`}
                >
                  <div className="text-2xl mb-1">{d.emoji}</div>
                  <div className="text-xs font-bold text-slate-900">{d.name}</div>
                  <div className="text-[11px] text-slate-500 font-body">{d.subtitle}</div>
                </button>
              ))}
            </div>

            {/* Dynamic Device Control */}
            {deviceId === 'mirror' && (
              <div className="bg-white p-4 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-slate-800">
                    ปรับมุมตกกระทบ (Angle of Incidence)
                  </label>
                  <span className="text-sm font-extrabold text-emerald-700 bg-emerald-50 px-3 py-0.5 rounded-lg">
                    มุมตกกระทบ {incidentAngle}° = มุมสะท้อน {incidentAngle}°
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={70}
                  step={5}
                  value={incidentAngle}
                  onChange={(e) => setIncidentAngle(Number(e.target.value))}
                  className="w-full lab-slider lab-slider-violet"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>10° (ใกล้เส้นแนวฉาก)</span>
                  <span className="font-bold text-violet-600">45° (เป้าหมายภารกิจ)</span>
                  <span>70° (เอียงมาก)</span>
                </div>
              </div>
            )}

            {(deviceId === 'convex' || deviceId === 'concave') && (
              <div className="bg-white p-4 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-slate-800">
                    ปรับความโค้ง / ความยาวโฟกัสของเลนส์
                  </label>
                  <span className="text-xs font-bold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg">
                    ระยะโฟกัส ~{Math.round(focalSlider / 10)} ซม.
                  </span>
                </div>
                <input
                  type="range"
                  min={95}
                  max={210}
                  step={5}
                  value={focalSlider}
                  onChange={(e) => setFocalSlider(Number(e.target.value))}
                  className="w-full lab-slider lab-slider-violet"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>เลนส์โค้งมาก (โฟกัสใกล้)</span>
                  <span>ปานกลาง</span>
                  <span>เลนส์โค้งน้อย (โฟกัสไกล)</span>
                </div>
              </div>
            )}

            {deviceId === 'prism' && (
              <div className="bg-white p-4 rounded-2xl border border-violet-200 flex items-start gap-3">
                <Info className="w-5 h-5 text-violet-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-slate-700 font-body">
                  <strong>ทำไมแสงขาวจึงแยกเป็นสายรุ้ง 7 สี?</strong> เพราะแสงขาวเกิดจากการรวมตัวของแสงสี 7 สี เมื่อแสงเดินทางเข้าสู่เนื้อแก้วปริซึม แสงแต่ละสีมีความเร็วเปลี่ยนไปไม่เท่ากัน <strong>สีม่วงหักเหมากที่สุด</strong> ส่วน<strong>สีแดงหักเหน้อยที่สุด</strong> จึงแยกเรียงกันเหมือนสายรุ้งหลังฝนตกครับ!
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
