import React, { useEffect, useMemo, useState } from 'react';
import {
  Zap,
  Power,
  Eye,
  EyeOff,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Lightbulb,
  Info,
  Sparkles,
} from 'lucide-react';
import { useLab } from '../../context/LabContext';
import FreeCircuitBuilder from './FreeCircuitBuilder';

const MATERIALS = [
  {
    id: 'copper',
    name: 'ลวดทองแดง',
    short: 'ทองแดง',
    conductor: true,
    factor: 1.0,
    color: '#D97706',
    stroke: '#92400E',
    emoji: '🟧',
    desc: 'โลหะทองแดงนำไฟฟ้าได้ดีมาก ใช้ทำสายไฟจริง',
  },
  {
    id: 'nail',
    name: 'ตะปูเหล็ก',
    short: 'ตะปูเหล็ก',
    conductor: true,
    factor: 0.95,
    color: '#94A3B8',
    stroke: '#475569',
    emoji: '🔩',
    desc: 'เหล็กเป็นโลหะที่ยอมให้กระแสไฟฟ้าไหลผ่านได้',
  },
  {
    id: 'spoon',
    name: 'ช้อนสเตนเลส',
    short: 'สเตนเลส',
    conductor: true,
    factor: 0.92,
    color: '#CBD5E1',
    stroke: '#64748B',
    emoji: '🥄',
    desc: 'โลหะผสมสเตนเลสเป็นตัวนำไฟฟ้า',
  },
  {
    id: 'graphite',
    name: 'ไส้ดินสอ (กราไฟต์)',
    short: 'ไส้ดินสอ',
    conductor: true,
    factor: 0.72,
    color: '#334155',
    stroke: '#0F172A',
    emoji: '✏️',
    desc: 'อโลหะพิเศษ (คาร์บอนรูปกราไฟต์) ที่นำไฟฟ้าได้!',
  },
  {
    id: 'eraser',
    name: 'ยางลบ',
    short: 'ยางลบ',
    conductor: false,
    factor: 0,
    color: '#F472B6',
    stroke: '#BE185D',
    emoji: '🩷',
    desc: 'ยางเป็นฉนวนไฟฟ้า ป้องกันไม่ให้ไฟรั่ว',
  },
  {
    id: 'plastic',
    name: 'ไม้บรรทัดพลาสติก',
    short: 'พลาสติก',
    conductor: false,
    factor: 0,
    color: '#38BDF8',
    stroke: '#0369A1',
    emoji: '📏',
    desc: 'พลาสติกเป็นฉนวนไฟฟ้า ใช้หุ้มฉนวนสายไฟ',
  },
  {
    id: 'wood',
    name: 'ไม้ไอติม',
    short: 'ไม้แห้ง',
    conductor: false,
    factor: 0,
    color: '#E7B98A',
    stroke: '#9A6B3A',
    emoji: '🪵',
    desc: 'ไม้แห้งไม่ยอมให้กระแสไฟฟ้าไหลผ่าน',
  },
  {
    id: 'glass',
    name: 'แท่งแก้ว',
    short: 'แก้ว',
    conductor: false,
    factor: 0,
    color: '#CFFAFE',
    stroke: '#0891B2',
    emoji: '🧪',
    desc: 'แก้วเป็นฉนวนไฟฟ้า ไม่นำไฟฟ้า',
  },
];

function BulbSVG({ x, y, brightness, installed, label, onToggle, removable }) {
  const glowRadius = 22 + brightness * 28;
  const isLit = installed && brightness > 0.05;

  return (
    <g>
      {/* Glow Halo */}
      {isLit && (
        <>
          <circle
            cx={x}
            cy={y - 14}
            r={glowRadius}
            fill="url(#bulbGlow)"
            opacity={Math.min(0.95, 0.35 + brightness * 0.65)}
          />
          {/* Sunburst rays */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const r1 = 25;
            const r2 = 29 + brightness * 9;
            return (
              <line
                key={deg}
                x1={x + Math.cos(rad) * r1}
                y1={y - 14 + Math.sin(rad) * r1}
                x2={x + Math.cos(rad) * r2}
                y2={y - 14 + Math.sin(rad) * r2}
                stroke="#F59E0B"
                strokeWidth={2.5}
                strokeLinecap="round"
                opacity={0.45 + brightness * 0.55}
              />
            );
          })}
        </>
      )}

      {/* Socket Base */}
      <rect
        x={x - 16}
        y={y + 6}
        width={32}
        height={16}
        rx={4}
        fill="#64748B"
        stroke="#334155"
        strokeWidth={2}
      />
      <circle cx={x - 18} cy={y + 14} r={4} fill="#334155" />
      <circle cx={x + 18} cy={y + 14} r={4} fill="#334155" />

      {installed ? (
        <g
          className={removable ? 'cursor-pointer' : ''}
          onClick={removable ? onToggle : undefined}
        >
          {/* Screw cap */}
          <rect x={x - 10} y={y} width={20} height={9} rx={2} fill="url(#presetBrass)" stroke="#475569" strokeWidth={1.5} />
          {/* Glass globe */}
          <circle
            cx={x}
            cy={y - 15}
            r={20}
            fill={isLit ? 'url(#presetGlassLit)' : 'url(#presetGlassOff)'}
            stroke={isLit ? '#D97706' : '#94A3B8'}
            strokeWidth={2.5}
          />
          {/* Filament */}
          <path
            d={`M ${x - 6} ${y} L ${x - 5} ${y - 13} Q ${x} ${y - 21} ${x + 5} ${y - 13} L ${x + 6} ${y}`}
            fill="none"
            stroke={isLit ? '#EA580C' : '#64748B'}
            strokeWidth={isLit ? 3 : 2}
            strokeLinecap="round"
          />
          {/* Highlight */}
          <path
            d={`M ${x - 11} ${y - 22} A 13 13 0 0 1 ${x - 3} ${y - 28}`}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={0.85}
          />
        </g>
      ) : (
        <g className="cursor-pointer" onClick={onToggle}>
          <circle
            cx={x}
            cy={y - 15}
            r={19}
            fill="#F8FAFC"
            stroke="#CBD5E1"
            strokeWidth={2}
            strokeDasharray="5 4"
          />
          <text x={x} y={y - 12} textAnchor="middle" fontSize="11" fill="#94A3B8" fontWeight="600">
            ถอดออก
          </text>
        </g>
      )}

      {/* Label & Action Button */}
      <text x={x} y={y + 38} textAnchor="middle" fontSize="12" fill="#1E293B" fontWeight="700">
        {label}
      </text>
      {removable && (
        <g onClick={onToggle} className="cursor-pointer">
          <rect
            x={x - 38}
            y={y + 44}
            width={76}
            height={22}
            rx={11}
            fill={installed ? '#FEE2E2' : '#DCFCE7'}
            stroke={installed ? '#F87171' : '#4ADE80'}
            strokeWidth={1.5}
          />
          <text
            x={x}
            y={y + 59}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill={installed ? '#B91C1C' : '#15803D'}
          >
            {installed ? 'ถอดหลอดออก' : 'ใส่หลอดกลับ'}
          </text>
        </g>
      )}
    </g>
  );
}

export default function CircuitLab() {
  const { completeMission, triggerSound } = useLab();

  const [mode, setMode] = useState('simple'); // 'simple' | 'series' | 'parallel' | 'free'
  const [batteries, setBatteries] = useState(1); // 1..3 (1.5V each)
  const [switchClosed, setSwitchClosed] = useState(false);
  const [selectedMaterialId, setSelectedMaterialId] = useState('copper');
  const [bulb1Installed, setBulb1Installed] = useState(true);
  const [bulb2Installed, setBulb2Installed] = useState(true);
  const [showFlow, setShowFlow] = useState(true);

  // Mission tracking state
  const [testedMaterials, setTestedMaterials] = useState({}); // { id: { name, conductor } }
  const [seriesRemovedTested, setSeriesRemovedTested] = useState(false);
  const [parallelRemovedTested, setParallelRemovedTested] = useState(false);

  const selectedMaterial = useMemo(
    () => MATERIALS.find((m) => m.id === selectedMaterialId) || MATERIALS[0],
    [selectedMaterialId]
  );

  // Physics Calculation
  const voltage = batteries * 1.5;

  const circuitState = useMemo(() => {
    if (!switchClosed) {
      return {
        isClosed: false,
        bulb1Bright: 0,
        bulb2Bright: 0,
        currentA: 0,
        branch1Flow: false,
        branch2Flow: false,
        mainFlow: false,
        statusTitle: 'วงจรเปิด — หลอดไฟดับ',
        statusDetail: 'กดปิดสวิตช์ที่สายไฟด้านล่างเพื่อให้กระแสไฟฟ้าไหลครบวงจร',
        isOverbright: false,
      };
    }

    if (mode === 'simple') {
      if (!selectedMaterial.conductor) {
        return {
          isClosed: false,
          bulb1Bright: 0,
          bulb2Bright: 0,
          currentA: 0,
          branch1Flow: false,
          branch2Flow: false,
          mainFlow: false,
          statusTitle: `${selectedMaterial.name} เป็น "ฉนวนไฟฟ้า"`,
          statusDetail: 'กระแสไฟฟ้าไม่สามารถไหลผ่านฉนวนได้ วงจรจึงไม่ครบ หลอดไฟไม่สว่าง',
          isOverbright: false,
        };
      }
      const bright = Math.min(1, (batteries / 2.2) * selectedMaterial.factor);
      const currentA = Number(((voltage / 3.0) * selectedMaterial.factor).toFixed(2));
      return {
        isClosed: true,
        bulb1Bright: bright,
        bulb2Bright: 0,
        currentA,
        branch1Flow: true,
        branch2Flow: false,
        mainFlow: true,
        statusTitle: `วงจรปิด — ${selectedMaterial.name} เป็น "ตัวนำไฟฟ้า"!`,
        statusDetail:
          batteries === 3
            ? 'ใช้ถ่าน 3 ก้อน (4.5V) หลอดไฟสว่างจ้ามาก! ในของจริงต้องระวังหลอดขาดถ้าแรงดันสูงเกินไป'
            : `กระแสไฟฟ้าไหลครบวงจรผ่าน${selectedMaterial.name} หลอดไฟสว่างระดับ ${Math.round(bright * 100)}%`,
        isOverbright: batteries === 3,
      };
    }

    if (mode === 'series') {
      if (!bulb1Installed || !bulb2Installed) {
        return {
          isClosed: false,
          bulb1Bright: 0,
          bulb2Bright: 0,
          currentA: 0,
          branch1Flow: false,
          branch2Flow: false,
          mainFlow: false,
          statusTitle: 'วงจรอนุกรมขาด! หลอดไฟดับทั้งหมด',
          statusDetail: 'เพราะการต่อแบบอนุกรมมีทางเดินไฟเส้นเดียว เมื่อถอดหลอดใดหลอดหนึ่ง กระแสไฟจะหยุดไหลทันที',
          isOverbright: false,
        };
      }
      // Voltage divides equally across 2 series bulbs -> dimmer than single bulb
      const bright = Math.min(0.85, (batteries / 4.4) * 1.0);
      const currentA = Number((voltage / 6.0).toFixed(2));
      return {
        isClosed: true,
        bulb1Bright: bright,
        bulb2Bright: bright,
        currentA,
        branch1Flow: true,
        branch2Flow: true,
        mainFlow: true,
        statusTitle: 'วงจรอนุกรมทำงาน — สังเกตความสว่างที่แบ่งกัน',
        statusDetail: 'หลอดไฟ 2 ดวงแบ่งแรงดันไฟฟ้ากัน ทำให้แต่ละดวงสว่างน้อยกว่าต่อหลอดเดียว ลองคลิก "ถอดหลอดออก" 1 ดวงดูสิ!',
        isOverbright: false,
      };
    }

    // parallel mode
    const b1 = bulb1Installed;
    const b2 = bulb2Installed;
    if (!b1 && !b2) {
      return {
        isClosed: false,
        bulb1Bright: 0,
        bulb2Bright: 0,
        currentA: 0,
        branch1Flow: false,
        branch2Flow: false,
        mainFlow: false,
        statusTitle: 'ไม่มีหลอดไฟในวงจรขนาน',
        statusDetail: 'ลองคลิก "ใส่หลอดกลับ" อย่างน้อย 1 ดวงเพื่อสังเกตการทำงานของวงจรขนาน',
        isOverbright: false,
      };
    }
    const singleBright = Math.min(1, batteries / 2.2);
    const activeCount = (b1 ? 1 : 0) + (b2 ? 1 : 0);
    const currentA = Number(((voltage / 3.0) * activeCount).toFixed(2));
    return {
      isClosed: true,
      bulb1Bright: b1 ? singleBright : 0,
      bulb2Bright: b2 ? singleBright : 0,
      currentA,
      branch1Flow: b1,
      branch2Flow: b2,
      mainFlow: true,
      statusTitle:
        activeCount === 1
          ? 'สุดยอด! อีกหลอดหนึ่งยังคงสว่างเท่าเดิม!'
          : 'วงจรขนานทำงาน — ทุกดวงสว่างเต็มที่เท่ากัน!',
      statusDetail:
        activeCount === 1
          ? 'เพราะวงจรขนานมีทางเดินกระแสไฟฟ้าแยกสาขา แม้ถอดออก 1 ดวง อีกสาขายังคงเป็นวงจรปิด!'
          : 'หลอดไฟแต่ละดวงได้รับแรงดันไฟเต็มจากถ่านไฟฉาย ลองคลิก "ถอดหลอดออก" 1 ดวงเพื่อเปรียบเทียบกับแบบอนุกรม!',
      isOverbright: batteries === 3,
    };
  }, [mode, batteries, switchClosed, selectedMaterial, bulb1Installed, bulb2Installed, voltage]);

  // Mission checks
  useEffect(() => {
    // Mission c1: Light up simple circuit
    if (mode === 'simple' && circuitState.isClosed && circuitState.bulb1Bright > 0) {
      completeMission('c1');
    }

    // Record material test when switch is closed in simple mode
    if (mode === 'simple' && switchClosed) {
      setTestedMaterials((prev) => {
        if (prev[selectedMaterial.id]) return prev;
        return {
          ...prev,
          [selectedMaterial.id]: {
            name: selectedMaterial.name,
            conductor: selectedMaterial.conductor,
          },
        };
      });
    }

    // Track series / parallel single bulb removal comparison
    if (mode === 'series' && switchClosed && (!bulb1Installed || !bulb2Installed)) {
      setSeriesRemovedTested(true);
    }
    if (
      mode === 'parallel' &&
      switchClosed &&
      ((bulb1Installed && !bulb2Installed) || (!bulb1Installed && bulb2Installed))
    ) {
      setParallelRemovedTested(true);
    }
  }, [mode, switchClosed, selectedMaterial, circuitState.isClosed, circuitState.bulb1Bright, bulb1Installed, bulb2Installed, completeMission]);

  // Check mission c2 (3 conductors + 2 insulators tested)
  const testedList = Object.values(testedMaterials);
  const conductorCount = testedList.filter((m) => m.conductor).length;
  const insulatorCount = testedList.filter((m) => !m.conductor).length;

  useEffect(() => {
    if (conductorCount >= 3 && insulatorCount >= 2) {
      completeMission('c2');
    }
  }, [conductorCount, insulatorCount, completeMission]);

  // Check mission c3 (tested both series & parallel bulb removal)
  useEffect(() => {
    if (seriesRemovedTested && parallelRemovedTested) {
      completeMission('c3');
    }
  }, [seriesRemovedTested, parallelRemovedTested, completeMission]);

  const flowClass =
    circuitState.currentA >= 1.2
      ? 'electron-flow-fast'
      : circuitState.currentA >= 0.45
      ? 'electron-flow'
      : 'electron-flow-slow';

  const handleToggleSwitch = () => {
    triggerSound('switch');
    setSwitchClosed((prev) => !prev);
  };

  const handleSelectMaterial = (id) => {
    triggerSound('click');
    setSelectedMaterialId(id);
  };

  const handleReset = () => {
    triggerSound('click');
    setBatteries(1);
    setSwitchClosed(false);
    setBulb1Installed(true);
    setBulb2Installed(true);
    setSelectedMaterialId('copper');
  };

  return (
    <div className="space-y-5">
      {/* Mode Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-card">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'simple', label: '1. วงจรอย่างง่าย & ทดสอบวัสดุ', badge: 'ตัวนำ-ฉนวน' },
            { id: 'series', label: '2. ต่อหลอดไฟแบบอนุกรม', badge: 'Series' },
            { id: 'parallel', label: '3. ต่อหลอดไฟแบบขนาน', badge: 'Parallel' },
            { id: 'free', label: '4. ต่อวงจรอิสระ', badge: 'Sandbox' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                triggerSound('click');
                setMode(tab.id);
                setBulb1Installed(true);
                setBulb2Installed(true);
              }}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
                mode === tab.id
                  ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25'
                  : 'bg-slate-100 text-slate-700 hover:bg-amber-50 hover:text-amber-700'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded-md ${
                  mode === tab.id ? 'bg-white/25 text-white' : 'bg-white text-slate-500'
                }`}
              >
                {tab.badge}
              </span>
            </button>
          ))}
        </div>

        {mode !== 'free' && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                triggerSound('click');
                setShowFlow((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                showFlow
                  ? 'bg-sky-50 border-sky-200 text-sky-700'
                  : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              {showFlow ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              ทิศทางกระแสไฟ
            </button>
            <button
              onClick={handleReset}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              รีเซ็ต
            </button>
          </div>
        )}
      </div>

      {/* Mode 4: Free-Form Circuit Sandbox */}
      {mode === 'free' && <FreeCircuitBuilder />}

      {/* Main Interactive SVG Circuit Bench (Preset Modes 1-3) */}
      {mode !== 'free' && (
      <div className="bg-white rounded-3xl border-2 border-amber-200/80 shadow-lab overflow-hidden">
        {/* Live Status Banner */}
        <div
          className={`px-5 py-3 flex flex-wrap items-center justify-between gap-3 border-b ${
            circuitState.isClosed
              ? 'bg-amber-50/90 border-amber-200'
              : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                circuitState.isClosed
                  ? 'bg-amber-400 text-white shadow-sm'
                  : 'bg-slate-200 text-slate-500'
              }`}
            >
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 text-sm sm:text-base flex flex-wrap items-center gap-2">
                <span>{circuitState.statusTitle}</span>
                {circuitState.isOverbright && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
                    ⚡ แรงดันสูงมาก (ระวังหลอดขาด)
                  </span>
                )}
              </div>
              <div className="text-xs sm:text-sm text-slate-600 font-body">
                {circuitState.statusDetail}
              </div>
            </div>
          </div>

          <button
            onClick={handleToggleSwitch}
            className={`px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 transition active:scale-95 ${
              switchClosed
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20'
                : 'bg-rose-500 hover:bg-rose-600 text-white shadow-md shadow-rose-500/20'
            }`}
          >
            <Power className="w-4 h-4" />
            {switchClosed ? 'สวิตช์ปิดอยู่ (กดเพื่อเปิด)' : 'กดปิดสวิตช์เปิดไฟ!'}
          </button>
        </div>

        {/* SVG Bench Canvas */}
        <div className="bg-lab-grid p-3 sm:p-5">
          <svg
            viewBox="0 0 760 390"
            className="w-full h-auto max-h-[410px] select-none"
            role="img"
            aria-label="โต๊ะทดลองวงจรไฟฟ้าเสมือนจริง"
          >
            <defs>
              <radialGradient id="bulbGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FDE047" stopOpacity="0.96" />
                <stop offset="52%" stopColor="#FBBF24" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="presetGlassLit" cx="38%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor="#FEF08A" />
                <stop offset="100%" stopColor="#F59E0B" />
              </radialGradient>
              <radialGradient id="presetGlassOff" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="65%" stopColor="#E2E8F0" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </radialGradient>
              <linearGradient id="presetBrass" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#64748B" />
                <stop offset="40%" stopColor="#E2E8F0" />
                <stop offset="75%" stopColor="#64748B" />
                <stop offset="100%" stopColor="#CBD5E1" />
              </linearGradient>
              <linearGradient id="presetBench" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFDF9" />
                <stop offset="100%" stopColor="#F4EFE6" />
              </linearGradient>
              <linearGradient id="presetBatBody" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#334155" />
                <stop offset="30%" stopColor="#1E293B" />
                <stop offset="70%" stopColor="#0F172A" />
                <stop offset="100%" stopColor="#334155" />
              </linearGradient>
              <linearGradient id="presetBatCopper" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="35%" stopColor="#F59E0B" />
                <stop offset="75%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>

            {/* Bench Frame */}
            <rect
              x="16"
              y="12"
              width="728"
              height="366"
              rx="22"
              fill="url(#presetBench)"
              stroke="#CBD5E1"
              strokeWidth="2"
            />

            {/* === WIRES BY MODE === */}
            {mode === 'simple' && (
              <g>
                {/* Main wire loop */}
                <path
                  d="M 110 110 L 110 85 L 362 85 M 398 85 L 620 85 L 620 150 M 620 245 L 620 315 L 435 315 M 335 315 L 110 315 L 110 275"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Animated Current Flow */}
                {showFlow && circuitState.mainFlow && (
                  <path
                    d="M 110 110 L 110 85 L 620 85 L 620 315 L 110 315 L 110 275"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="4"
                    strokeLinecap="round"
                    className={flowClass}
                  />
                )}

                {/* Single Bulb on top */}
                <BulbSVG
                  x={380}
                  y={71}
                  brightness={circuitState.bulb1Bright}
                  installed={true}
                  label={`หลอดไฟ (${Math.round(circuitState.bulb1Bright * 100)}%)`}
                  removable={false}
                />

                {/* Alligator Clips & Material Tester on right side */}
                <rect
                  x="555"
                  y="142"
                  width="130"
                  height="114"
                  rx="14"
                  fill="#F8FAFC"
                  stroke={selectedMaterial.conductor && switchClosed ? '#10B981' : '#CBD5E1'}
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
                <rect
                  x="558"
                  y="116"
                  width="124"
                  height="22"
                  rx="11"
                  fill="#FFFFFF"
                  stroke="#E2E8F0"
                  strokeWidth="1.5"
                />
                <text x="620" y="131" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">
                  ช่องหนีบวัสดุทดสอบ
                </text>
                {/* Top & bottom alligator clamps */}
                <polygon points="612,148 628,148 624,164 616,164" fill="#EF4444" stroke="#991B1B" strokeWidth="1.5" />
                <polygon points="612,246 628,246 624,230 616,230" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />

                {/* Clamped Material Bar */}
                <rect
                  x="598"
                  y="164"
                  width="44"
                  height="66"
                  rx="8"
                  fill={selectedMaterial.color}
                  stroke={selectedMaterial.stroke}
                  strokeWidth="2.5"
                />
                <text x="620" y="201" textAnchor="middle" fontSize="22">
                  {selectedMaterial.emoji}
                </text>
                <text x="620" y="272" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0F172A">
                  {selectedMaterial.name}
                </text>
              </g>
            )}

            {mode === 'series' && (
              <g>
                {/* Series loop with 2 bulbs */}
                <path
                  d="M 110 110 L 110 85 L 272 85 M 308 85 L 482 85 M 518 85 L 635 85 L 635 315 L 435 315 M 335 315 L 110 315 L 110 275"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {showFlow && circuitState.mainFlow && (
                  <path
                    d="M 110 110 L 110 85 L 635 85 L 635 315 L 110 315 L 110 275"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="4"
                    strokeLinecap="round"
                    className={flowClass}
                  />
                )}

                <BulbSVG
                  x={290}
                  y={71}
                  brightness={circuitState.bulb1Bright}
                  installed={bulb1Installed}
                  label="หลอดไฟที่ 1"
                  removable={true}
                  onToggle={() => {
                    triggerSound('click');
                    setBulb1Installed((v) => !v);
                  }}
                />
                <BulbSVG
                  x={500}
                  y={71}
                  brightness={circuitState.bulb2Bright}
                  installed={bulb2Installed}
                  label="หลอดไฟที่ 2"
                  removable={true}
                  onToggle={() => {
                    triggerSound('click');
                    setBulb2Installed((v) => !v);
                  }}
                />

                {/* Series helper hint */}
                <rect x="260" y="175" width="270" height="58" rx="14" fill="#FEF3C7" stroke="#FCD34D" strokeWidth="1.5" />
                <text x="395" y="199" textAnchor="middle" fontSize="13" fontWeight="700" fill="#92400E">
                  การต่อแบบอนุกรม (Series)
                </text>
                <text x="395" y="219" textAnchor="middle" fontSize="11.5" fill="#B45309">
                  กระแสไฟไหลผ่านหลอดที่ 1 แล้วจึงต่อไปหลอดที่ 2
                </text>
              </g>
            )}

            {mode === 'parallel' && (
              <g>
                {/* Outer main path + Upper branch (y=85) + Lower branch (y=212) */}
                <path
                  d="M 110 110 L 110 85 L 372 85 M 408 85 L 635 85 L 635 315 L 435 315 M 335 315 L 110 315 L 110 275"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Parallel inner branch */}
                <path
                  d="M 225 85 L 225 212 L 372 212 M 408 212 L 555 212 L 555 85"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Animated Current Flows per branch */}
                {showFlow && circuitState.mainFlow && (
                  <>
                    {/* Battery to junction & return */}
                    <path
                      d="M 110 110 L 110 85 L 225 85"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="4"
                      className={flowClass}
                    />
                    <path
                      d="M 555 85 L 635 85 L 635 315 L 110 315 L 110 275"
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth="4"
                      className={flowClass}
                    />
                    {circuitState.branch1Flow && (
                      <path
                        d="M 225 85 L 555 85"
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth="4"
                        className={flowClass}
                      />
                    )}
                    {circuitState.branch2Flow && (
                      <path
                        d="M 225 85 L 225 212 L 555 212 L 555 85"
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth="4"
                        className={flowClass}
                      />
                    )}
                  </>
                )}

                {/* Junction dots on top of animated flow dashes */}
                <circle cx="225" cy="85" r="6" fill="#0F172A" />
                <circle cx="555" cy="85" r="6" fill="#0F172A" />

                <BulbSVG
                  x={390}
                  y={71}
                  brightness={circuitState.bulb1Bright}
                  installed={bulb1Installed}
                  label="สาขาบน (หลอดที่ 1)"
                  removable={true}
                  onToggle={() => {
                    triggerSound('click');
                    setBulb1Installed((v) => !v);
                  }}
                />
                <BulbSVG
                  x={390}
                  y={198}
                  brightness={circuitState.bulb2Bright}
                  installed={bulb2Installed}
                  label="สาขาล่าง (หลอดที่ 2)"
                  removable={true}
                  onToggle={() => {
                    triggerSound('click');
                    setBulb2Installed((v) => !v);
                  }}
                />
              </g>
            )}

            {/* === BATTERY PACK (Left Side) === */}
            <g>
              <rect x="64" y="108" width="92" height="170" rx="14" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="2" />
              <text x="110" y="100" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#475569">
                แหล่งกำเนิดไฟ ({voltage.toFixed(1)}V)
              </text>
              {Array.from({ length: batteries }).map((_, idx) => {
                const cellHeight = 44;
                const gap = 8;
                const totalH = batteries * cellHeight + (batteries - 1) * gap;
                const startY = 193 - totalH / 2;
                const cy = startY + idx * (cellHeight + gap);
                return (
                  <g key={idx}>
                    {/* Positive cap */}
                    <rect x="99" y={cy - 5} width="22" height="6" rx="2" fill="#EF4444" />
                    {/* Battery body */}
                    <rect
                      x="82"
                      y={cy}
                      width="56"
                      height={cellHeight}
                      rx="7"
                      fill="url(#presetBatBody)"
                      stroke="#0F172A"
                      strokeWidth="1.5"
                    />
                    {/* Top amber band */}
                    <rect x="82" y={cy} width="56" height="16" rx="5" fill="url(#presetBatCopper)" />
                    {/* Cylinder specular sheen */}
                    <rect x="90" y={cy + 2} width="7" height={cellHeight - 4} rx="3" fill="rgba(255,255,255,0.18)" />
                    <text x="110" y={cy + 12} textAnchor="middle" fontSize="10" fontWeight="800" fill="#78350F">
                      + 1.5V
                    </text>
                    <text x="110" y={cy + 34} textAnchor="middle" fontSize="11" fontWeight="700" fill="#94A3B8">
                      −
                    </text>
                  </g>
                );
              })}
            </g>

            {/* === INTERACTIVE KNIFE SWITCH (Bottom Center) === */}
            <g onClick={handleToggleSwitch} className="cursor-pointer">
              <rect
                x="265"
                y="286"
                width="240"
                height="58"
                rx="14"
                fill={switchClosed ? '#ECFDF5' : '#FFF1F2'}
                stroke={switchClosed ? '#34D399' : '#FDA4AF'}
                strokeWidth="2"
              />
              {/* Wire leads entering widened switch base */}
              <line x1="265" y1="315" x2="335" y2="315" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
              <line x1="435" y1="315" x2="505" y2="315" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
              {showFlow && circuitState.mainFlow && (
                <>
                  <line x1="505" y1="315" x2="435" y2="315" stroke="#F59E0B" strokeWidth="4" className={flowClass} />
                  <line x1="335" y1="315" x2="265" y2="315" stroke="#F59E0B" strokeWidth="4" className={flowClass} />
                </>
              )}
              {/* Left & right terminals */}
              <circle cx="335" cy="315" r="7" fill="#334155" />
              <circle cx="435" cy="315" r="7" fill="#334155" />
              {/* Lever arm */}
              <line
                x1="335"
                y1="315"
                x2={switchClosed ? 435 : 422}
                y2={switchClosed ? 315 : 276}
                stroke={switchClosed ? '#059669' : '#E11D48'}
                strokeWidth="7"
                strokeLinecap="round"
              />
              {/* Handle knob */}
              <circle
                cx={switchClosed ? 426 : 422}
                cy={switchClosed ? 315 : 276}
                r="8"
                fill={switchClosed ? '#10B981' : '#F43F5E'}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <text
                x="385"
                y="336"
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="700"
                fill={switchClosed ? '#047857' : '#BE123C'}
              >
                {switchClosed ? 'สวิตช์ปิด (วงจรปิด) — คลิกเพื่อเปิด' : 'สวิตช์เปิด (วงจรเปิด) — คลิกเพื่อปิด'}
              </text>
            </g>
          </svg>
        </div>

        {/* Live Telemetry & Battery Controls */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Battery Count Control */}
          <div className="lg:col-span-5 bg-white p-3.5 rounded-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-500" />
                จำนวนถ่านไฟฉาย (ต่ออนุกรม)
              </span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                {batteries} ก้อน = {voltage.toFixed(1)} V
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((count) => (
                <button
                  key={count}
                  onClick={() => {
                    triggerSound('click');
                    setBatteries(count);
                  }}
                  className={`py-2 px-3 rounded-xl text-sm font-bold border transition ${
                    batteries === count
                      ? 'bg-amber-500 border-amber-600 text-white shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-amber-50'
                  }`}
                >
                  🔋 {count} ก้อน ({(count * 1.5).toFixed(1)}V)
                </button>
              ))}
            </div>
          </div>

          {/* Digital Meters */}
          <div className="lg:col-span-7 grid grid-cols-3 gap-3">
            <div className="bg-white p-3 rounded-2xl border border-slate-200 text-center">
              <div className="text-[11px] font-semibold text-slate-500">แรงดันไฟฟ้า (V)</div>
              <div className="text-xl font-extrabold text-amber-600 mt-0.5">
                {voltage.toFixed(1)} <span className="text-xs font-semibold">V</span>
              </div>
            </div>
            <div className="bg-white p-3 rounded-2xl border border-slate-200 text-center">
              <div className="text-[11px] font-semibold text-slate-500">กระแสไฟฟ้ารวม (A)</div>
              <div className="text-xl font-extrabold text-sky-600 mt-0.5">
                {circuitState.currentA.toFixed(2)} <span className="text-xs font-semibold">A</span>
              </div>
            </div>
            <div className="bg-white p-3 rounded-2xl border border-slate-200 text-center">
              <div className="text-[11px] font-semibold text-slate-500">ความสว่างหลอดไฟ</div>
              <div className="text-xl font-extrabold text-emerald-600 mt-0.5">
                {Math.round(Math.max(circuitState.bulb1Bright, circuitState.bulb2Bright) * 100)}%
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Mode 1 Extra: Material Picker + Auto Conductor/Insulator Log Table */}
      {mode === 'simple' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 8 Materials Selector */}
          <div className="lg:col-span-7 bg-white p-5 rounded-3xl border border-slate-200 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                เลือกวัสดุมาหนีบในช่องทดสอบ (ตัวนำ vs ฉนวน)
              </h3>
              <span className="text-xs text-slate-500">คลิกเลือกแล้วปิดสวิตช์ดูผล</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {MATERIALS.map((mat) => {
                const isSelected = mat.id === selectedMaterialId;
                const tested = testedMaterials[mat.id];
                return (
                  <button
                    key={mat.id}
                    onClick={() => handleSelectMaterial(mat.id)}
                    className={`p-3 rounded-2xl border-2 text-left transition relative ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50 shadow-sm'
                        : 'border-slate-200 bg-slate-50/60 hover:border-amber-300 hover:bg-white'
                    }`}
                  >
                    <div className="text-2xl mb-1">{mat.emoji}</div>
                    <div className="text-xs font-bold text-slate-900 leading-tight">{mat.name}</div>
                    {tested && (
                      <span
                        className={`inline-block mt-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                          tested.conductor
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {tested.conductor ? 'ตัวนำไฟฟ้า' : 'ฉนวนไฟฟ้า'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 p-3 rounded-xl bg-amber-50/70 border border-amber-100 text-xs text-amber-900 flex items-start gap-2 font-body">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>เกร็ดวิทย์ของ {selectedMaterial.name}:</strong> {selectedMaterial.desc}
              </span>
            </div>
          </div>

          {/* Live Recorded Table */}
          <div className="lg:col-span-5 bg-white p-5 rounded-3xl border border-slate-200 shadow-card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-900 text-base">สมุดบันทึกผลทดสอบวัสดุ</h3>
              <span className="text-xs font-semibold text-slate-500">
                ตัวนำ {conductorCount}/3 • ฉนวน {insulatorCount}/2
              </span>
            </div>

            {testedList.length === 0 ? (
              <div className="p-6 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-sm text-slate-500">
                ปิดสวิตช์แล้วลองเปลี่ยนวัสดุต่างๆ ผลการทดลองจะถูกบันทึกในตารางนี้อัตโนมัติครับ
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-xs">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="py-2 px-3 text-left font-bold">วัสดุที่ทดสอบ</th>
                      <th className="py-2 px-3 text-center font-bold">หลอดไฟ</th>
                      <th className="py-2 px-3 text-right font-bold">จัดกลุ่ม</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {testedList.map((row) => (
                      <tr key={row.name} className="bg-white">
                        <td className="py-2 px-3 font-medium text-slate-800">{row.name}</td>
                        <td className="py-2 px-3 text-center">
                          {row.conductor ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> สว่าง
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-rose-600 font-bold">
                              <XCircle className="w-3.5 h-3.5" /> ดับ
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                              row.conductor
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {row.conductor ? 'ตัวนำ' : 'ฉนวน'}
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
      )}

      {/* Mode 2/3 Extra: Comparison Card */}
      {(mode === 'series' || mode === 'parallel') && (
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-bold text-slate-900 text-base">
              ตารางเปรียบเทียบ: การต่อหลอดไฟแบบอนุกรม vs แบบขนาน
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-full font-bold ${
                  seriesRemovedTested
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {seriesRemovedTested ? '✓' : '○'} ทดลองถอดหลอดแบบอนุกรมแล้ว
              </span>
              <span
                className={`px-2.5 py-1 rounded-full font-bold ${
                  parallelRemovedTested
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {parallelRemovedTested ? '✓' : '○'} ทดลองถอดหลอดแบบขนานแล้ว
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-body">
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
              <div className="font-bold text-amber-900 mb-1">แบบอนุกรม (Series)</div>
              <ul className="space-y-1 text-slate-700 list-disc list-inside text-xs sm:text-sm">
                <li>กระแสไฟฟ้าไหลผ่านเส้นทางเดียวเรียงต่อกัน</li>
                <li>หลอดไฟแต่ละดวงสว่างน้อยลงเมื่อเพิ่มจำนวนหลอด</li>
                <li>หากถอดหรือเสีย 1 ดวง <strong>หลอดที่เหลือจะดับทั้งหมด</strong></li>
              </ul>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
              <div className="font-bold text-emerald-900 mb-1">แบบขนาน (Parallel)</div>
              <ul className="space-y-1 text-slate-700 list-disc list-inside text-xs sm:text-sm">
                <li>กระแสไฟฟ้าแยกไหลหลายสาขาอิสระต่อกัน</li>
                <li>หลอดไฟทุกดวงได้รับแรงดันเท่าเดิม จึงสว่างเท่ากัน</li>
                <li>หากถอดหรือเสีย 1 ดวง <strong>หลอดอื่นยังคงสว่างอยู่</strong> (ใช้ในบ้านเรือน)</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
