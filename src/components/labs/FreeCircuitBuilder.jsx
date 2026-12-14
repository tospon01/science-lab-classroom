import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RotateCw,
  ArrowLeftRight,
  Trash2,
  Power,
  Eye,
  EyeOff,
  AlertTriangle,
  Sparkles,
  Plus,
  Eraser,
  Gauge,
  Cable,
  Camera,
  Volume2,
} from 'lucide-react';
import { COMPONENT_SPECS, solveCircuit } from '../../utils/circuitSolver';
import { useLab } from '../../context/LabContext';

const BOARD_W = 840;
const BOARD_H = 450;
const TERM_OFFSET = 44;

const PALETTE_ITEMS = [
  { type: 'battery', name: 'ถ่าน 1.5V', emoji: '🔋', desc: 'แหล่งกำเนิดไฟ' },
  { type: 'bulb', name: 'หลอดไฟ', emoji: '💡', desc: 'หลอดไส้สว่าง' },
  { type: 'led_red', name: 'LED แดง', emoji: '🔴', desc: 'มีขั้ว + / −' },
  { type: 'led_green', name: 'LED เขียว', emoji: '🟢', desc: 'มีขั้ว + / −' },
  { type: 'led_blue', name: 'LED น้ำเงิน', emoji: '🔵', desc: 'มีขั้ว + / −' },
  { type: 'buzzer', name: 'ออดไฟฟ้า', emoji: '🔔', desc: 'ส่งเสียงเตือน' },
  { type: 'motor', name: 'พัดลมจิ๋ว', emoji: '🌀', desc: 'หมุนตามกระแส' },
  { type: 'switch', name: 'สวิตช์', emoji: '🔌', desc: 'เปิด-ปิดวงจร' },
  { type: 'resistor', name: 'ตัวต้านทาน', emoji: '🎛️', desc: 'ลดกระแสไฟ' },
  { type: 'conductor', name: 'คลิปโลหะ', emoji: '📎', desc: 'ตัวนำไฟฟ้า' },
  { type: 'insulator', name: 'ยางลบ', emoji: '🩷', desc: 'ฉนวนไฟฟ้า' },
];

const TEMPLATES = {
  basic: {
    label: 'วงจรพื้นฐาน',
    components: [
      { id: 'bat-1', type: 'battery', x: 180, y: 220, rotation: 270 },
      { id: 'bulb-1', type: 'bulb', x: 440, y: 120, rotation: 0 },
      { id: 'sw-1', type: 'switch', x: 440, y: 320, rotation: 0, closed: false },
    ],
    wires: [
      { id: 'w-1', from: 'bat-1:1', to: 'bulb-1:0' },
      { id: 'w-2', from: 'bulb-1:1', to: 'sw-1:1' },
      { id: 'w-3', from: 'sw-1:0', to: 'bat-1:0' },
    ],
  },
  alarmLeds: {
    label: 'สัญญาณไฟ LED + ออดเตือนภัย',
    components: [
      { id: 'bat-1', type: 'battery', x: 140, y: 160, rotation: 270 },
      { id: 'bat-2', type: 'battery', x: 140, y: 300, rotation: 270 },
      { id: 'led-1', type: 'led_red', x: 440, y: 90, rotation: 0 },
      { id: 'led-2', type: 'led_green', x: 440, y: 190, rotation: 0 },
      { id: 'buz-1', type: 'buzzer', x: 440, y: 290, rotation: 0 },
      { id: 'sw-1', type: 'switch', x: 440, y: 390, rotation: 0, closed: true },
    ],
    wires: [
      { id: 'w-1', from: 'bat-2:1', to: 'bat-1:0' },
      { id: 'w-2', from: 'bat-1:1', to: 'led-1:0' },
      { id: 'w-3', from: 'led-1:0', to: 'led-2:0' },
      { id: 'w-4', from: 'led-2:0', to: 'buz-1:0' },
      { id: 'w-5', from: 'led-1:1', to: 'led-2:1' },
      { id: 'w-6', from: 'led-2:1', to: 'buz-1:1' },
      { id: 'w-7', from: 'buz-1:1', to: 'sw-1:1' },
      { id: 'w-8', from: 'sw-1:0', to: 'bat-2:0' },
    ],
  },
  parallelFan: {
    label: 'หลอดไฟ + พัดลม (ขนาน)',
    components: [
      { id: 'bat-1', type: 'battery', x: 140, y: 160, rotation: 270 },
      { id: 'bat-2', type: 'battery', x: 140, y: 300, rotation: 270 },
      { id: 'bulb-1', type: 'bulb', x: 440, y: 100, rotation: 0 },
      { id: 'mot-1', type: 'motor', x: 440, y: 230, rotation: 0 },
      { id: 'sw-1', type: 'switch', x: 440, y: 360, rotation: 0, closed: true },
    ],
    wires: [
      { id: 'w-1', from: 'bat-2:1', to: 'bat-1:0' },
      { id: 'w-2', from: 'bat-1:1', to: 'bulb-1:0' },
      { id: 'w-3', from: 'bulb-1:0', to: 'mot-1:0' },
      { id: 'w-4', from: 'bulb-1:1', to: 'mot-1:1' },
      { id: 'w-5', from: 'mot-1:1', to: 'sw-1:1' },
      { id: 'w-6', from: 'sw-1:0', to: 'bat-2:0' },
    ],
  },
  empty: {
    label: 'กระดานเปล่า',
    components: [],
    wires: [],
  },
};

function getTerminalCoords(comp, termIdx) {
  const rad = ((comp.rotation || 0) * Math.PI) / 180;
  const localX = termIdx === 0 ? -TERM_OFFSET : TERM_OFFSET;
  return {
    x: comp.x + localX * Math.cos(rad),
    y: comp.y + localX * Math.sin(rad),
  };
}

function getWireBezier(p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) {
    const d = `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
    return { d, dReverse: d, midX: p1.x, midY: p1.y };
  }
  const curve = Math.min(28, dist * 0.12);
  const cx = (p1.x + p2.x) / 2;
  const cy = (p1.y + p2.y) / 2 + (Math.abs(dy) < 25 ? curve * 0.5 : 0);
  const midX = 0.25 * p1.x + 0.5 * cx + 0.25 * p2.x;
  const midY = 0.25 * p1.y + 0.5 * cy + 0.25 * p2.y;
  return {
    d: `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`,
    dReverse: `M ${p2.x} ${p2.y} Q ${cx} ${cy} ${p1.x} ${p1.y}`,
    midX,
    midY,
  };
}

function isPolarizedComponent(type) {
  return type === 'battery' || type === 'motor' || Boolean(COMPONENT_SPECS[type]?.isLed);
}

let buzzerAudioCtx = null;

function getBuzzerAudioCtx() {
  if (typeof window === 'undefined') return null;
  if (!buzzerAudioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      buzzerAudioCtx = new AudioContextClass();
    }
  }
  if (buzzerAudioCtx && buzzerAudioCtx.state === 'suspended') {
    buzzerAudioCtx.resume().catch(() => {});
  }
  return buzzerAudioCtx;
}

function playBuzzerBeep() {
  try {
    const ctx = getBuzzerAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  } catch {
    // ignore audio block
  }
}

export default function FreeCircuitBuilder() {
  const { completeMission, triggerSound, currentStudent } = useLab();

  const [components, setComponents] = useState(() => TEMPLATES.basic.components.map((c) => ({ ...c })));
  const [wires, setWires] = useState(() => TEMPLATES.basic.wires.map((w) => ({ ...w })));
  const [selectedId, setSelectedId] = useState(null);
  const [selectedWireId, setSelectedWireId] = useState(null);
  const [wireStart, setWireStart] = useState(null);
  const [pointerPos, setPointerPos] = useState({ x: 420, y: 225 });
  const [showFlow, setShowFlow] = useState(true);
  const [showMeters, setShowMeters] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const idCounterRef = useRef(30);
  const savedNoticeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (savedNoticeTimerRef.current) {
        clearTimeout(savedNoticeTimerRef.current);
      }
    };
  }, []);

  const solution = useMemo(() => solveCircuit(components, wires), [components, wires]);

  // Complete Mission c4 once student interacts & safely powers a light, fan, or buzzer
  useEffect(() => {
    if (
      hasInteracted &&
      !solution.hasShortCircuit &&
      (solution.litBulbs > 0 || solution.spinningMotors > 0 || solution.activeBuzzers > 0)
    ) {
      completeMission('c4');
    }
  }, [
    hasInteracted,
    solution.hasShortCircuit,
    solution.litBulbs,
    solution.spinningMotors,
    solution.activeBuzzers,
    completeMission,
  ]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setWireStart(null);
        setSelectedId(null);
        setSelectedWireId(null);
        return;
      }
      const activeTag = document.activeElement?.tagName;
      const isTyping =
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag) ||
        Boolean(document.activeElement?.isContentEditable);
      if ((e.key === 'Delete' || e.key === 'Backspace') && !isTyping) {
        if (selectedId) {
          e.preventDefault();
          handleDeleteComponent(selectedId);
        } else if (selectedWireId) {
          e.preventDefault();
          handleDeleteWire(selectedWireId);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, selectedWireId]);

  const toBoardCoords = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return { x: 420, y: 225 };
    const ctm = svg.getScreenCTM?.();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const local = pt.matrixTransform(ctm.inverse());
      return { x: local.x, y: local.y };
    }
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * BOARD_W,
      y: ((clientY - rect.top) / rect.height) * BOARD_H,
    };
  };

  const handleAddComponent = (type) => {
    triggerSound('click');
    setHasInteracted(true);
    idCounterRef.current += 1;
    const newId = `${type}-${idCounterRef.current}`;

    const candidateSpots = [
      { x: 420, y: 220 },
      { x: 280, y: 220 },
      { x: 560, y: 220 },
      { x: 420, y: 120 },
      { x: 420, y: 320 },
      { x: 660, y: 140 },
      { x: 660, y: 300 },
      { x: 240, y: 120 },
      { x: 240, y: 320 },
    ];
    let spot = candidateSpots.find(
      (pt) => !components.some((c) => Math.hypot(c.x - pt.x, c.y - pt.y) < 70)
    );
    if (!spot) {
      const idx = components.length;
      spot = {
        x: 160 + ((idx * 90) % 520),
        y: 120 + ((idx * 70) % 240),
      };
    }

    const newComp = {
      id: newId,
      type,
      x: spot.x,
      y: spot.y,
      rotation: 0,
      ...(type === 'switch' ? { closed: false } : {}),
    };
    setComponents((prev) => [...prev, newComp]);
    setSelectedId(newId);
    setSelectedWireId(null);
    setWireStart(null);
  };

  const handleLoadTemplate = (key) => {
    triggerSound('click');
    const tpl = TEMPLATES[key];
    setComponents(tpl.components.map((c) => ({ ...c })));
    setWires(tpl.wires.map((w) => ({ ...w })));
    setSelectedId(null);
    setSelectedWireId(null);
    setWireStart(null);
    if (key !== 'empty') setHasInteracted(true);
  };

  const handleRotateSelected = (id = selectedId) => {
    if (!id) return;
    triggerSound('click');
    setHasInteracted(true);
    setComponents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, rotation: ((c.rotation || 0) + 90) % 360 } : c))
    );
  };

  const handleFlipPolarity = (id = selectedId) => {
    if (!id) return;
    const target = components.find((c) => c.id === id);
    if (!target || !isPolarizedComponent(target.type)) return;
    triggerSound('switch');
    setHasInteracted(true);
    setComponents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, rotation: ((c.rotation || 0) + 180) % 360 } : c))
    );
    const swapEndpoint = (end) => {
      if (end === `${id}:0`) return `${id}:1`;
      if (end === `${id}:1`) return `${id}:0`;
      return end;
    };
    setWires((prev) =>
      prev.map((w) => ({
        ...w,
        from: swapEndpoint(w.from),
        to: swapEndpoint(w.to),
      }))
    );
    setWireStart((prev) => (prev ? swapEndpoint(prev) : prev));
  };

  const handleToggleSwitch = (id) => {
    triggerSound('switch');
    setHasInteracted(true);
    setComponents((prev) =>
      prev.map((c) => (c.id === id && c.type === 'switch' ? { ...c, closed: !c.closed } : c))
    );
  };

  const handleDeleteComponent = (id = selectedId) => {
    if (!id) return;
    triggerSound('click');
    setHasInteracted(true);
    setComponents((prev) => prev.filter((c) => c.id !== id));
    setWires((prev) =>
      prev.filter((w) => !w.from.startsWith(`${id}:`) && !w.to.startsWith(`${id}:`))
    );
    setSelectedId((prev) => (prev === id ? null : prev));
    setWireStart((prev) => (prev && prev.startsWith(`${id}:`) ? null : prev));
  };

  const handleDeleteWire = (wireId) => {
    triggerSound('click');
    setHasInteracted(true);
    setWires((prev) => prev.filter((w) => w.id !== wireId));
    setSelectedWireId((prev) => (prev === wireId ? null : prev));
  };

  // Export crisp 2x PNG image of the student's circuit
  const handleSavePng = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    triggerSound('success');

    const clone = svgEl.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(BOARD_W));
    clone.setAttribute('height', String(BOARD_H));

    // Inline basic font family & current-flow dasharray so exported PNG renders cleanly
    const styleNode = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    styleNode.textContent = `
      text { font-family: "Prompt", "Sarabun", sans-serif; }
      .electron-flow, .electron-flow-fast, .electron-flow-slow { stroke-dasharray: 8 12; }
    `;
    clone.insertBefore(styleNode, clone.firstChild);

    const svgData = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const studentName = currentStudent?.name || 'นักเรียน';
    const studentGrade = currentStudent?.grade || '';
    const studentNumber = currentStudent?.number ?? '-';

    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(url);
    };
    img.onload = () => {
      const scale = 2;
      const footerH = 54;
      const canvas = document.createElement('canvas');
      canvas.width = BOARD_W * scale;
      canvas.height = (BOARD_H + footerH) * scale;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#FFFDF8';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, BOARD_W * scale, BOARD_H * scale);

      // Branded student footer strip
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, BOARD_H * scale, canvas.width, footerH * scale);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `bold ${15 * scale}px Prompt, Sarabun, sans-serif`;
      ctx.fillText(
        `ผลงานวงจรไฟฟ้า: ${studentName} (${studentGrade} เลขที่ ${studentNumber})`,
        24 * scale,
        (BOARD_H + 33) * scale,
        470 * scale
      );
      ctx.fillStyle = '#38BDF8';
      ctx.textAlign = 'right';
      ctx.font = `bold ${13 * scale}px Prompt, Sarabun, sans-serif`;
      ctx.fillText(
        `วิทย์คิดสนุก Lab • หลอดติด ${solution.litBulbs}/${solution.totalBulbs} • กระแสรวม ${solution.totalCurrent.toFixed(2)} A`,
        (BOARD_W - 24) * scale,
        (BOARD_H + 33) * scale,
        310 * scale
      );

      URL.revokeObjectURL(url);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `วงจรไฟฟ้า_${studentName.replace(/\s+/g, '_')}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setSavedNotice(true);
      if (savedNoticeTimerRef.current) clearTimeout(savedNoticeTimerRef.current);
      savedNoticeTimerRef.current = setTimeout(() => {
        setSavedNotice(false);
        savedNoticeTimerRef.current = null;
      }, 2600);
    };
    img.src = url;
  };

  const handleTerminalClick = (e, termKey) => {
    e.stopPropagation();
    setSelectedWireId(null);

    if (!wireStart) {
      triggerSound('click');
      setWireStart(termKey);
      return;
    }

    if (wireStart === termKey) {
      setWireStart(null);
      return;
    }

    const compA = wireStart.split(':')[0];
    const compB = termKey.split(':')[0];
    if (compA === compB) {
      triggerSound('error');
      setWireStart(null);
      return;
    }

    const exists = wires.some(
      (w) =>
        (w.from === wireStart && w.to === termKey) ||
        (w.from === termKey && w.to === wireStart)
    );
    if (!exists) {
      triggerSound('switch');
      setHasInteracted(true);
      idCounterRef.current += 1;
      setWires((prev) => [
        ...prev,
        { id: `w-${idCounterRef.current}`, from: wireStart, to: termKey },
      ]);
    }
    setWireStart(null);
  };

  const handleComponentPointerDown = (e, comp) => {
    e.stopPropagation();
    if (wireStart) setWireStart(null);
    setSelectedId(comp.id);
    setSelectedWireId(null);

    const pt = toBoardCoords(e.clientX, e.clientY);
    dragRef.current = {
      id: comp.id,
      offsetX: comp.x - pt.x,
      offsetY: comp.y - pt.y,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false,
    };
  };

  const handleSvgPointerMove = (e) => {
    const pt = toBoardCoords(e.clientX, e.clientY);
    setPointerPos(pt);

    if (!dragRef.current) return;
    const dist = Math.hypot(
      e.clientX - dragRef.current.startClientX,
      e.clientY - dragRef.current.startClientY
    );
    if (dist > 4) {
      dragRef.current.moved = true;
      setHasInteracted(true);
    }

    if (dragRef.current.moved) {
      const snappedX = Math.max(
        60,
        Math.min(BOARD_W - 60, Math.round((pt.x + dragRef.current.offsetX) / 20) * 20)
      );
      const snappedY = Math.max(
        60,
        Math.min(BOARD_H - 60, Math.round((pt.y + dragRef.current.offsetY) / 20) * 20)
      );
      const movingId = dragRef.current.id;
      setComponents((prev) =>
        prev.map((c) => (c.id === movingId ? { ...c, x: snappedX, y: snappedY } : c))
      );
    }
  };

  const handleSvgPointerUp = () => {
    if (dragRef.current && !dragRef.current.moved) {
      const clicked = components.find((c) => c.id === dragRef.current.id);
      if (clicked && clicked.type === 'switch') {
        handleToggleSwitch(clicked.id);
      } else if (clicked && clicked.type === 'buzzer' && solution.componentResults[clicked.id]?.isBuzzing) {
        playBuzzerBeep();
      }
    }
    dragRef.current = null;
  };

  const terminalMap = useMemo(() => {
    const map = {};
    components.forEach((c) => {
      map[`${c.id}:0`] = getTerminalCoords(c, 0);
      map[`${c.id}:1`] = getTerminalCoords(c, 1);
    });
    return map;
  }, [components]);

  const selectedComp = components.find((c) => c.id === selectedId) || null;

  return (
    <div className="space-y-4">
      {/* Component Palette Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 shadow-card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className="font-extrabold text-slate-900 text-sm">
              กล่องอุปกรณ์ต่อวงจรอิสระ (11 ชนิด — คลิกเพื่อวางบนกระดาน)
            </span>
          </div>

          {/* Starter Templates */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-400 mr-1">ตัวอย่าง:</span>
            {Object.entries(TEMPLATES).map(([key, tpl]) => (
              <button
                key={key}
                onClick={() => handleLoadTemplate(key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                  key === 'empty'
                    ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-amber-50 hover:border-amber-300'
                }`}
              >
                {key === 'empty' ? '🧹 ล้างกระดานเปล่า' : tpl.label}
              </button>
            ))}
          </div>
        </div>

        {/* 11 Component Add Buttons */}
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
          {PALETTE_ITEMS.map((item) => (
            <button
              key={item.type}
              onClick={() => handleAddComponent(item.type)}
              className="group p-2 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-amber-50 hover:border-amber-400 transition flex items-center gap-2 text-left active:scale-95"
            >
              <span className="text-xl shrink-0 group-hover:scale-110 transition">{item.emoji}</span>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-900 flex items-center gap-0.5 truncate">
                  <Plus className="w-3 h-3 text-amber-600 shrink-0" />
                  {item.name}
                </div>
                <div className="text-[10px] text-slate-500 font-body truncate">{item.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Free-Form SVG Circuit Canvas */}
      <div className="bg-white rounded-3xl border-2 border-amber-200/90 shadow-lab overflow-hidden">
        {/* Top Interactive Status & Action Toolbar */}
        <div
          className={`px-4 sm:px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2.5 ${
            solution.hasShortCircuit
              ? 'bg-rose-50 border-rose-200'
              : wireStart
              ? 'bg-sky-50 border-sky-200'
              : 'bg-amber-50/60 border-amber-100'
          }`}
        >
          {/* Left status message */}
          <div className="flex items-center gap-2.5 min-w-0">
            {solution.hasShortCircuit ? (
              <>
                <div className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 animate-pulse">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-extrabold text-rose-800">
                    ⚠️ ระวัง! เกิดไฟฟ้าลัดวงจร (Short Circuit)
                  </div>
                  <div className="text-[11px] sm:text-xs text-rose-700 font-body">
                    ถ่านไฟฉายต่อตรงไม่ผ่านหลอดไฟ พัดลม หรือออด ทำให้กระแสไหลแรงมากและถ่านร้อนได้
                  </div>
                </div>
              </>
            ) : wireStart ? (
              <>
                <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                  <Cable className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-extrabold text-sky-900">
                    กำลังลากสายไฟ... คลิกที่ขั้ววงกลมของอุปกรณ์อีกชิ้นเพื่อเชื่อมต่อ!
                  </div>
                  <div className="text-[11px] text-sky-700 font-body">
                    คลิกพื้นที่ว่างบนกระดานหรือกด Esc เพื่อยกเลิกการลากเส้นนี้
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700">
                  💡 ไฟติด {solution.litBulbs}/{solution.totalBulbs}
                </span>
                {solution.spinningMotors > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 border border-emerald-200 text-emerald-800">
                    🌀 พัดลมหมุน {solution.spinningMotors}
                  </span>
                )}
                {solution.activeBuzzers > 0 && (
                  <button
                    onClick={playBuzzerBeep}
                    className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 flex items-center gap-1 transition"
                    title="คลิกเพื่อฟังเสียงออดไฟฟ้า"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> 🔔 ออดดัง! (คลิกฟัง)
                  </button>
                )}
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-sky-700">
                  ⚡ กระแสรวม {solution.totalCurrent.toFixed(2)} A
                </span>
              </div>
            )}
          </div>

          {/* Right Action Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedComp && (
              <div className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-xl border border-amber-300 shadow-sm">
                <span className="text-[11px] font-bold text-amber-800 px-1">
                  {COMPONENT_SPECS[selectedComp.type]?.short}
                </span>
                {selectedComp.type === 'switch' && (
                  <button
                    onClick={() => handleToggleSwitch(selectedComp.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                      selectedComp.closed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-500 text-white'
                    }`}
                  >
                    <Power className="w-3 h-3" />
                    {selectedComp.closed ? 'เปิดสวิตช์' : 'ปิดสวิตช์'}
                  </button>
                )}
                {isPolarizedComponent(selectedComp.type) && (
                  <button
                    onClick={() => handleFlipPolarity(selectedComp.id)}
                    className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] font-bold flex items-center gap-1"
                    title="สลับขั้วบวก-ลบ (+/−) โดยไม่ทำให้สายไฟพันกัน"
                  >
                    <ArrowLeftRight className="w-3 h-3" /> กลับขั้ว (+/−)
                  </button>
                )}
                <button
                  onClick={() => handleRotateSelected(selectedComp.id)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-100 text-slate-700 hover:text-sky-800 text-[11px] font-bold flex items-center gap-1"
                  title="หมุนทิศทางการวาง 90 องศา"
                >
                  <RotateCw className="w-3 h-3" /> หมุน 90°
                </button>
                <button
                  onClick={() => handleDeleteComponent(selectedComp.id)}
                  className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> ลบ
                </button>
              </div>
            )}

            {selectedWireId && (
              <button
                onClick={() => handleDeleteWire(selectedWireId)}
                className="px-3 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold flex items-center gap-1 shadow-sm"
              >
                <Eraser className="w-3.5 h-3.5" /> ลบสายไฟ
              </button>
            )}

            <button
              onClick={handleSavePng}
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 shadow-sm transition"
              title="บันทึกภาพวงจรไฟฟ้าเป็นไฟล์รูปภาพ PNG ส่งครู"
            >
              <Camera className="w-3.5 h-3.5" />
              {savedNotice ? 'บันทึกแล้ว ✓' : 'เซฟภาพ PNG'}
            </button>

            <button
              onClick={() => setShowMeters((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 transition ${
                showMeters
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" /> V/A
            </button>
            <button
              onClick={() => setShowFlow((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 transition ${
                showFlow
                  ? 'bg-sky-50 border-sky-200 text-sky-700'
                  : 'bg-white border-slate-200 text-slate-500'
              }`}
            >
              {showFlow ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              กระแสไฟ
            </button>
          </div>
        </div>

        {/* SVG Interactive Realistic Breadboard */}
        <div className="bg-slate-200/70 p-2 sm:p-4">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${BOARD_W} ${BOARD_H}`}
            className="w-full h-auto max-h-[470px] rounded-2xl border-2 border-slate-300 shadow-inner select-none touch-none"
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerLeave={handleSvgPointerUp}
            onClick={() => {
              setWireStart(null);
              setSelectedId(null);
              setSelectedWireId(null);
            }}
            role="img"
            aria-label="กระดานต่อวงจรไฟฟ้าอิสระ"
          >
            <defs>
              {/* Workbench surface gradient */}
              <linearGradient id="benchSurface" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFDF9" />
                <stop offset="100%" stopColor="#F5F1E8" />
              </linearGradient>

              <pattern id="pegGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <circle cx="20" cy="20" r="1.5" fill="#CBD5E1" />
              </pattern>

              {/* Realistic Drop Shadow */}
              <filter id="compShadow" x="-25%" y="-25%" width="150%" height="150%">
                <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#0F172A" floodOpacity="0.18" />
              </filter>

              {/* 3D Cylindrical Battery Metallic Gradients */}
              <linearGradient id="batMetalDark" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="30%" stopColor="#1E293B" />
                <stop offset="75%" stopColor="#0F172A" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
              <linearGradient id="batCopperTop" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="30%" stopColor="#F59E0B" />
                <stop offset="75%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <linearGradient id="brassScrew" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#94A3B8" />
                <stop offset="40%" stopColor="#E2E8F0" />
                <stop offset="70%" stopColor="#64748B" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </linearGradient>

              {/* Realistic Glass Bulb & Glow */}
              <radialGradient id="freeBulbGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.98" />
                <stop offset="45%" stopColor="#FBBF24" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="glassOff" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="65%" stopColor="#E2E8F0" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </radialGradient>
              <radialGradient id="glassLit" cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor="#FEF08A" />
                <stop offset="100%" stopColor="#F59E0B" />
              </radialGradient>

              {/* LED Colored Blooms */}
              <radialGradient id="glow_led_red" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#EF4444" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#F87171" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="glow_led_green" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#22C55E" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#4ADE80" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#22C55E" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="glow_led_blue" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#60A5FA" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
              </radialGradient>

              {/* Metallic Fan Housing & Buzzer */}
              <radialGradient id="buzzerBody" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#475569" />
                <stop offset="70%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#0F172A" />
              </radialGradient>
              <linearGradient id="resistorCeramic" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FEF3C7" />
                <stop offset="45%" stopColor="#F5D08A" />
                <stop offset="100%" stopColor="#C28E43" />
              </linearGradient>
            </defs>

            {/* Realistic Lab Mat Surface */}
            <rect x="0" y="0" width={BOARD_W} height={BOARD_H} fill="url(#benchSurface)" />
            <rect x="0" y="0" width={BOARD_W} height={BOARD_H} fill="url(#pegGrid)" />

            {/* Empty board prompt */}
            {components.length === 0 && (
              <g pointerEvents="none">
                <text
                  x={BOARD_W / 2}
                  y={BOARD_H / 2 - 12}
                  textAnchor="middle"
                  fontSize="16"
                  fontWeight="700"
                  fill="#64748B"
                >
                  กระดานว่างพร้อมให้คุณประดิษฐ์วงจรแล้ว!
                </text>
                <text
                  x={BOARD_W / 2}
                  y={BOARD_H / 2 + 14}
                  textAnchor="middle"
                  fontSize="13"
                  fill="#94A3B8"
                >
                  คลิกเลือกอุปกรณ์จากกล่องด้านบน แล้วคลิกที่ขั้ววงกลมเพื่อลากสายไฟเชื่อมต่อกัน
                </text>
              </g>
            )}

            {/* === WIRES LAYER === */}
            {wires.map((w) => {
              const p1 = terminalMap[w.from];
              const p2 = terminalMap[w.to];
              if (!p1 || !p2) return null;

              const { d, dReverse, midX, midY } = getWireBezier(p1, p2);
              const wRes = solution.wireResults[w.id] || {};
              const isSelected = selectedWireId === w.id;
              const isHotShort = solution.hasShortCircuit && wRes.absCurrent > 2.2;
              const flowSpeedClass =
                wRes.absCurrent >= 1.1
                  ? 'electron-flow-fast'
                  : wRes.absCurrent >= 0.35
                  ? 'electron-flow'
                  : 'electron-flow-slow';

              return (
                <g
                  key={w.id}
                  className="cursor-pointer group"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isSelected) {
                      handleDeleteWire(w.id);
                    } else {
                      triggerSound('click');
                      setSelectedWireId(w.id);
                      setSelectedId(null);
                      setWireStart(null);
                    }
                  }}
                >
                  <path d={d} fill="none" stroke="transparent" strokeWidth="18" />

                  {/* Wire soft desk shadow */}
                  <path
                    d={d}
                    fill="none"
                    stroke="rgba(15, 23, 42, 0.14)"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    transform="translate(0, 3)"
                  />

                  {isSelected && (
                    <path
                      d={d}
                      fill="none"
                      stroke="#F43F5E"
                      strokeWidth="12"
                      strokeLinecap="round"
                      opacity="0.3"
                    />
                  )}

                  {/* Outer insulated cable */}
                  <path
                    d={d}
                    fill="none"
                    stroke={isHotShort ? '#DC2626' : isSelected ? '#E11D48' : '#1E293B'}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  {/* Subtle cable sheen */}
                  <path
                    d={d}
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    transform="translate(0, -1.5)"
                  />

                  {/* Animated Current Flow */}
                  {showFlow && wRes.hasFlow && (
                    <path
                      d={wRes.direction >= 0 ? d : dReverse}
                      fill="none"
                      stroke={isHotShort ? '#FDE047' : '#FBBF24'}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      className={flowSpeedClass}
                    />
                  )}

                  {isSelected && (
                    <g transform={`translate(${midX}, ${midY})`}>
                      <circle r="11" fill="#E11D48" stroke="#FFFFFF" strokeWidth="2" />
                      <text y="4" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FFFFFF">
                        ×
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* === LIVE WIRE PREVIEW === */}
            {wireStart && terminalMap[wireStart] && (
              <path
                d={getWireBezier(terminalMap[wireStart], pointerPos).d}
                fill="none"
                stroke="#0284C7"
                strokeWidth="4"
                strokeDasharray="7 6"
                strokeLinecap="round"
                pointerEvents="none"
              />
            )}

            {/* === COMPONENTS LAYER === */}
            {components.map((comp) => {
              const spec = COMPONENT_SPECS[comp.type];
              const res = solution.componentResults[comp.id] || {};
              const isSelected = selectedId === comp.id;
              const t0 = terminalMap[`${comp.id}:0`];
              const t1 = terminalMap[`${comp.id}:1`];

              return (
                <g key={comp.id}>
                  <g
                    transform={`translate(${comp.x}, ${comp.y}) rotate(${comp.rotation || 0})`}
                    onPointerDown={(e) => handleComponentPointerDown(e, comp)}
                    onClick={(e) => e.stopPropagation()}
                    className="cursor-grab active:cursor-grabbing"
                    filter="url(#compShadow)"
                  >
                    {isSelected && (
                      <rect
                        x="-42"
                        y="-32"
                        width="84"
                        height="64"
                        rx="14"
                        fill="rgba(14, 165, 233, 0.08)"
                        stroke="#0284C7"
                        strokeWidth="2"
                        strokeDasharray="5 4"
                      />
                    )}

                    {/* Metallic lead wires */}
                    <line x1="-44" y1="0" x2="-24" y2="0" stroke="#64748B" strokeWidth="4.5" strokeLinecap="round" />
                    <line x1="24" y1="0" x2="44" y2="0" stroke="#64748B" strokeWidth="4.5" strokeLinecap="round" />

                    {/* === REALISTIC 3D BATTERY === */}
                    {comp.type === 'battery' && (
                      <g>
                        {res.isShortCircuit && (
                          <circle
                            r="37"
                            fill="rgba(239, 68, 68, 0.28)"
                            stroke="#EF4444"
                            strokeWidth="2.5"
                            strokeDasharray="4 3"
                          />
                        )}
                        {/* Cylindrical body */}
                        <rect
                          x="-29"
                          y="-19"
                          width="55"
                          height="38"
                          rx="7"
                          fill="url(#batMetalDark)"
                          stroke={res.isShortCircuit ? '#DC2626' : '#0F172A'}
                          strokeWidth="1.5"
                        />
                        {/* Copper positive collar */}
                        <rect x="7" y="-19" width="19" height="38" rx="4" fill="url(#batCopperTop)" />
                        {/* Specular cylinder highlight */}
                        <rect x="-26" y="-14" width="49" height="5" rx="2.5" fill="rgba(255,255,255,0.22)" />
                        {/* Metallic positive button cap */}
                        <rect x="26" y="-9" width="7" height="18" rx="2.5" fill="url(#brassScrew)" stroke="#475569" strokeWidth="1" />
                        <text x="16.5" y="4.5" textAnchor="middle" fontSize="14" fontWeight="900" fill="#451A03">
                          +
                        </text>
                        <text x="-16" y="4.5" textAnchor="middle" fontSize="14" fontWeight="900" fill="#CBD5E1">
                          −
                        </text>
                        <text x="-4" y="13.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#94A3B8">
                          1.5V
                        </text>
                      </g>
                    )}

                    {/* === REALISTIC INCANDESCENT BULB === */}
                    {comp.type === 'bulb' && (
                      <g>
                        {res.isLit && (
                          <circle
                            cx="0"
                            cy="-6"
                            r={26 + res.brightness * 30}
                            fill="url(#freeBulbGlow)"
                            opacity={0.45 + res.brightness * 0.55}
                          />
                        )}
                        {/* Porcelain socket base */}
                        <rect x="-22" y="7" width="44" height="11" rx="4" fill="#334155" stroke="#0F172A" strokeWidth="1.5" />
                        {/* Threaded brass collar */}
                        <rect x="-10" y="-1" width="20" height="9" rx="2" fill="url(#brassScrew)" stroke="#475569" strokeWidth="1" />
                        {/* Glass globe */}
                        <circle
                          cx="0"
                          cy="-14"
                          r="20"
                          fill={res.isLit ? 'url(#glassLit)' : 'url(#glassOff)'}
                          stroke={res.isLit ? '#D97706' : '#94A3B8'}
                          strokeWidth="2"
                        />
                        {/* Tungsten filament */}
                        <path
                          d="M -6 -1 L -5 -13 Q 0 -22 5 -13 L 6 -1"
                          fill="none"
                          stroke={res.isLit ? '#EA580C' : '#64748B'}
                          strokeWidth={res.isLit ? 3 : 1.8}
                          strokeLinecap="round"
                        />
                        {/* Crisp glass reflection arc */}
                        <path
                          d="M -11 -21 A 13 13 0 0 1 -2 -27"
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="3"
                          strokeLinecap="round"
                          opacity="0.9"
                        />
                      </g>
                    )}

                    {/* === REALISTIC COLORED LEDs (RED / GREEN / BLUE) === */}
                    {spec?.isLed && (
                      <g>
                        {res.isLit && (
                          <circle
                            cx="0"
                            cy="-6"
                            r={24 + res.brightness * 26}
                            fill={`url(#glow_${comp.type})`}
                            opacity={0.45 + res.brightness * 0.55}
                          />
                        )}
                        {/* Polarity base housing */}
                        <rect x="-24" y="4" width="48" height="12" rx="5" fill="#1E293B" />
                        {/* LED Dome */}
                        <path
                          d="M -15 4 L -15 -10 A 15 15 0 0 1 15 -10 L 15 4 Z"
                          fill={res.isLit ? spec.ledColor : `${spec.ledColor}55`}
                          stroke={spec.ledColor}
                          strokeWidth="2.2"
                        />
                        {/* Inner glowing semiconductor core */}
                        <rect
                          x="-4"
                          y="-10"
                          width="8"
                          height="8"
                          rx="2"
                          fill={res.isLit ? '#FFFFFF' : '#475569'}
                          opacity={res.isLit ? 0.95 : 0.6}
                        />
                        {/* Specular dome gloss */}
                        <path
                          d="M -9 -14 A 9 9 0 0 1 -1 -20"
                          fill="none"
                          stroke="#FFFFFF"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          opacity="0.85"
                        />
                        {/* Anode (+) left / Cathode (-) right indicators */}
                        <text x="-17" y="13" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FCA5A5">
                          +
                        </text>
                        <text x="17" y="13" textAnchor="middle" fontSize="10" fontWeight="900" fill="#94A3B8">
                          −
                        </text>
                      </g>
                    )}

                    {/* === REALISTIC PIEZO BUZZER === */}
                    {comp.type === 'buzzer' && (
                      <g>
                        {/* Radiating sound waves when active */}
                        {res.isBuzzing && (
                          <>
                            <circle
                              cx="0"
                              cy="0"
                              r="26"
                              fill="none"
                              stroke="#F59E0B"
                              strokeWidth="3"
                              className="buzzer-wave"
                            />
                            <circle
                              cx="0"
                              cy="0"
                              r="26"
                              fill="none"
                              stroke="#FB923C"
                              strokeWidth="2.5"
                              className="buzzer-wave-delayed"
                            />
                          </>
                        )}
                        <circle
                          cx="0"
                          cy="0"
                          r="23"
                          fill="url(#buzzerBody)"
                          stroke={res.isBuzzing ? '#F59E0B' : '#475569'}
                          strokeWidth="2.5"
                        />
                        <circle cx="0" cy="0" r="14" fill="none" stroke="#64748B" strokeWidth="1.5" strokeDasharray="3 3" />
                        {/* Acoustic center pinhole */}
                        <circle cx="0" cy="0" r="6" fill={res.isBuzzing ? '#FDE047' : '#020617'} stroke="#94A3B8" strokeWidth="1.5" />
                      </g>
                    )}

                    {/* === REALISTIC MINI FAN MOTOR === */}
                    {comp.type === 'motor' && (
                      <g>
                        <circle
                          cx="0"
                          cy="0"
                          r="25"
                          fill={res.isSpinning ? '#ECFDF5' : '#F8FAFC'}
                          stroke={res.isSpinning ? '#10B981' : '#475569'}
                          strokeWidth="3"
                        />
                        <circle cx="0" cy="0" r="21" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
                        <g
                          style={
                            res.isSpinning
                              ? {
                                  animation: `${
                                    res.motorSpeed >= 0 ? 'fanSpinCW' : 'fanSpinCCW'
                                  } ${Math.max(0.24, 0.95 / Math.abs(res.motorSpeed)).toFixed(
                                    2
                                  )}s linear infinite`,
                                  transformBox: 'fill-box',
                                  transformOrigin: 'center',
                                }
                              : undefined
                          }
                        >
                          <circle cx="0" cy="0" r="22" fill="transparent" />
                          {[0, 120, 240].map((deg) => (
                            <ellipse
                              key={deg}
                              cx="0"
                              cy="-11"
                              rx="5.5"
                              ry="10.5"
                              fill={res.isSpinning ? '#0284C7' : '#94A3B8'}
                              stroke={res.isSpinning ? '#0369A1' : '#64748B'}
                              strokeWidth="1"
                              transform={`rotate(${deg})`}
                            />
                          ))}
                          <circle r="5.5" fill="url(#brassScrew)" stroke="#1E293B" strokeWidth="1.5" />
                        </g>
                      </g>
                    )}

                    {/* === REALISTIC KNIFE SWITCH === */}
                    {comp.type === 'switch' && (
                      <g>
                        <rect
                          x="-29"
                          y="-17"
                          width="58"
                          height="34"
                          rx="10"
                          fill={comp.closed ? '#ECFDF5' : '#FFF1F2'}
                          stroke={comp.closed ? '#10B981' : '#F43F5E'}
                          strokeWidth="2"
                        />
                        <circle cx="-18" cy="2" r="5" fill="url(#brassScrew)" stroke="#334155" strokeWidth="1.5" />
                        <circle cx="18" cy="2" r="5" fill="url(#brassScrew)" stroke="#334155" strokeWidth="1.5" />
                        <line
                          x1="-18"
                          y1="2"
                          x2={comp.closed ? 18 : 14}
                          y2={comp.closed ? 2 : -16}
                          stroke={comp.closed ? '#059669' : '#E11D48'}
                          strokeWidth="5.5"
                          strokeLinecap="round"
                        />
                        <circle
                          cx={comp.closed ? 13 : 14}
                          cy={comp.closed ? 2 : -16}
                          r="4.5"
                          fill="#1E293B"
                          stroke="#FFFFFF"
                          strokeWidth="1.5"
                        />
                      </g>
                    )}

                    {/* === REALISTIC CERAMIC RESISTOR === */}
                    {comp.type === 'resistor' && (
                      <g>
                        <rect
                          x="-26"
                          y="-12"
                          width="52"
                          height="24"
                          rx="9"
                          fill="url(#resistorCeramic)"
                          stroke="#92400E"
                          strokeWidth="1.8"
                        />
                        <rect x="-15" y="-12" width="5" height="24" fill="#2563EB" />
                        <rect x="-4" y="-12" width="5" height="24" fill="#16A34A" />
                        <rect x="7" y="-12" width="5" height="24" fill="#DC2626" />
                        <rect x="-22" y="-9" width="44" height="3.5" rx="2" fill="rgba(255,255,255,0.35)" />
                      </g>
                    )}

                    {/* === CONDUCTOR (Paperclip) === */}
                    {comp.type === 'conductor' && (
                      <g>
                        <rect
                          x="-26"
                          y="-13"
                          width="52"
                          height="26"
                          rx="13"
                          fill="url(#brassScrew)"
                          stroke="#475569"
                          strokeWidth="1.8"
                        />
                        <rect
                          x="-17"
                          y="-6"
                          width="34"
                          height="12"
                          rx="6"
                          fill="none"
                          stroke="#1E293B"
                          strokeWidth="2.5"
                        />
                      </g>
                    )}

                    {/* === INSULATOR (Eraser) === */}
                    {comp.type === 'insulator' && (
                      <g>
                        <rect
                          x="-26"
                          y="-14"
                          width="52"
                          height="28"
                          rx="6"
                          fill="#F472B6"
                          stroke="#BE185D"
                          strokeWidth="1.8"
                        />
                        <rect x="-26" y="-14" width="16" height="28" rx="4" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
                        <rect x="-22" y="-10" width="44" height="4" rx="2" fill="rgba(255,255,255,0.35)" />
                      </g>
                    )}
                  </g>

                  {/* Upright Label & Telemetry */}
                  {(() => {
                    const isVertical = ((comp.rotation || 0) % 180 + 180) % 180 === 90;
                    const hasMeter = showMeters && (res.voltage > 0 || res.current > 0);
                    const placeRight = isVertical
                      ? comp.x < 115 || (comp.x > BOARD_W / 2 && comp.x <= BOARD_W - 115)
                      : false;
                    const labelX = isVertical ? comp.x + (placeRight ? 30 : -30) : comp.x;
                    const labelAnchor = isVertical ? (placeRight ? 'start' : 'end') : 'middle';
                    const labelY = isVertical
                      ? comp.y + (hasMeter ? -3 : 4)
                      : comp.y + 36;
                    const meterY = isVertical ? comp.y + 11 : comp.y + 48;
                    const haloStyle = {
                      paintOrder: 'stroke',
                      stroke: 'rgba(255, 253, 249, 0.94)',
                      strokeWidth: 4,
                      strokeLinejoin: 'round',
                    };

                    return (
                      <g pointerEvents="none">
                        <text
                          x={labelX}
                          y={labelY}
                          textAnchor={labelAnchor}
                          fontSize="10.5"
                          fontWeight="700"
                          fill={res.isReversed ? '#DC2626' : '#1E293B'}
                          style={haloStyle}
                        >
                          {comp.type === 'switch'
                            ? comp.closed
                              ? 'สวิตช์ (ปิด)'
                              : 'สวิตช์ (เปิด)'
                            : comp.type === 'bulb'
                            ? `หลอดไฟ ${Math.round((res.brightness || 0) * 100)}%`
                            : spec?.isLed
                            ? res.isReversed
                              ? `${spec.short} (กลับขั้ว! กดกลับขั้ว +/−)`
                              : `${spec.short} ${Math.round((res.brightness || 0) * 100)}%`
                            : comp.type === 'buzzer'
                            ? res.isBuzzing
                              ? 'ออดไฟฟ้า (ดัง!)'
                              : 'ออดไฟฟ้า'
                            : comp.type === 'motor' && res.isSpinning
                            ? `พัดลม ${res.motorSpeed > 0 ? '↻ ตามเข็ม' : '↺ ทวนเข็ม'}`
                            : spec?.short}
                        </text>
                        {hasMeter && (
                          <text
                            x={labelX}
                            y={meterY}
                            textAnchor={labelAnchor}
                            fontSize="9.5"
                            fontWeight="700"
                            fill={res.isShortCircuit ? '#DC2626' : '#0369A1'}
                            style={haloStyle}
                          >
                            {res.voltage.toFixed(1)}V • {res.current.toFixed(2)}A
                          </text>
                        )}
                      </g>
                    );
                  })()}

                  {/* Interactive Terminal Pegs */}
                  {[
                    { idx: 0, pt: t0, key: `${comp.id}:0`, isPos: Boolean(spec?.isLed) },
                    { idx: 1, pt: t1, key: `${comp.id}:1`, isPos: comp.type === 'battery' },
                  ].map((term) => {
                    const isStart = wireStart === term.key;
                    const isCandidate = wireStart && !wireStart.startsWith(`${comp.id}:`);
                    return (
                      <g
                        key={term.key}
                        onClick={(e) => handleTerminalClick(e, term.key)}
                        className="cursor-crosshair"
                      >
                        {(isStart || isCandidate) && (
                          <circle
                            cx={term.pt.x}
                            cy={term.pt.y}
                            r={isStart ? 15 : 13}
                            fill={isStart ? 'rgba(2, 132, 199, 0.25)' : 'rgba(14, 165, 233, 0.16)'}
                            stroke="#0284C7"
                            strokeWidth={isStart ? 2.5 : 1.5}
                          />
                        )}
                        <circle cx={term.pt.x} cy={term.pt.y} r="15" fill="transparent" />
                        <circle
                          cx={term.pt.x}
                          cy={term.pt.y}
                          r="7.5"
                          fill={
                            isStart
                              ? '#0284C7'
                              : term.isPos
                              ? '#EF4444'
                              : comp.type === 'battery' || spec?.isLed
                              ? '#3B82F6'
                              : '#FFFFFF'
                          }
                          stroke={isStart ? '#0369A1' : '#334155'}
                          strokeWidth="2.5"
                        />
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Bottom Kid-Friendly Quick Guide */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-slate-600 font-body">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 font-extrabold flex items-center justify-center shrink-0">
              1
            </span>
            <span>
              <strong>วาง & ลากสายไฟ:</strong> คลิกอุปกรณ์ด้านบน แล้วคลิกขั้ววงกลม 2 ข้างเพื่อต่อสาย
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-rose-100 text-rose-800 font-extrabold flex items-center justify-center shrink-0">
              2
            </span>
            <span>
              <strong>หลอด LED มีขั้ว:</strong> ต่อขั้ว <strong className="text-rose-600">+ (สีแดง)</strong> เข้าฝั่งบวกของถ่าน ถ้าดับให้คลิกที่ LED แล้วกดปุ่ม <strong>กลับขั้ว (+/−)</strong>!
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold flex items-center justify-center shrink-0">
              3
            </span>
            <span>
              <strong>ส่งงานคุณครู:</strong> กดปุ่ม <strong>เซฟภาพ PNG</strong> เพื่อดาวน์โหลดภาพวงจรพร้อมชื่อของคุณ!
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
