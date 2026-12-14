import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  Activity,
  Music,
  ShieldAlert,
  ShieldCheck,
  Info,
  Play,
} from 'lucide-react';
import { useLab } from '../../context/LabContext';

let soundLabAudioCtx = null;

function getSoundLabAudioCtx() {
  if (typeof window === 'undefined') return null;
  if (!soundLabAudioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      soundLabAudioCtx = new AudioContextClass();
    }
  }
  if (soundLabAudioCtx && soundLabAudioCtx.state === 'suspended') {
    soundLabAudioCtx.resume().catch(() => {});
  }
  return soundLabAudioCtx;
}

function playPhysicsTone({ freq, volume = 0.25, duration = 0.55, type = 'sine' }) {
  try {
    const ctx = getSoundLabAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    // Smooth attack + decay envelope so it sounds warm and musical
    const safeVol = Math.max(0.02, Math.min(0.32, volume));
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(safeVol, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // gracefully ignore if browser blocks audio
  }
}

const DEFAULT_BOTTLES = [
  { id: 0, label: 'ขวดที่ 1', waterPct: 80, note: 'โด (ต่ำ)' },
  { id: 1, label: 'ขวดที่ 2', waterPct: 65, note: 'เร' },
  { id: 2, label: 'ขวดที่ 3', waterPct: 48, note: 'มี' },
  { id: 3, label: 'ขวดที่ 4', waterPct: 32, note: 'ฟา' },
  { id: 4, label: 'ขวดที่ 5', waterPct: 16, note: 'ซอล (สูง)' },
];

function getBottleFreq(waterPct) {
  // Tapping glass bottle: MORE water -> heavier vibrating mass -> LOWER pitch!
  // 85% water -> ~262 Hz (C4), 10% water -> ~587 Hz (D5)
  return Math.round(620 - waterPct * 4.2);
}

function getDbComparison(db) {
  if (db < 50) return 'เทียบเท่า: เสียงกระซิบ / ห้องสมุดเงียบ (ปลอดภัยมาก)';
  if (db < 70) return 'เทียบเท่า: เสียงพูดคุยปกติในห้องเรียน (ปลอดภัย)';
  if (db < 85) return 'เทียบเท่า: เสียงจราจร / เครื่องดูดฝุ่น (เริ่มดัง ควรระวัง)';
  return '⚠️ เทียบเท่า: เสียงคอนเสิร์ต / เครื่องตัดหญ้า (อันตรายต่อหู! ควรใส่ที่ครอบหู)';
}

export default function SoundLab() {
  const { completeMission } = useLab();

  const [subMode, setSubMode] = useState('oscilloscope'); // 'oscilloscope' | 'music'

  // === SUB-MODE 1: OSCILLOSCOPE ===
  const [frequency, setFrequency] = useState(440); // 220..880 Hz
  const [loudness, setLoudness] = useState(55); // 15..100 %
  const [isPlayingWave, setIsPlayingWave] = useState(false);
  const [pitchChecks, setPitchChecks] = useState({ low: false, high: false });
  const [dbChecks, setDbChecks] = useState({ danger: false, safeAfter: false });

  // === SUB-MODE 2: MUSIC (WATER BOTTLES & GUITAR STRING) ===
  const [bottles, setBottles] = useState(DEFAULT_BOTTLES);
  const [struckBottle, setStruckBottle] = useState(null);
  const [tappedBottleIds, setTappedBottleIds] = useState({});

  const [stringLength, setStringLength] = useState(60); // 25..95 (%)
  const [stringTension, setStringTension] = useState(55); // 20..100 (%)
  const [stringPlucked, setStringPlucked] = useState(false);
  const [guitarChecks, setGuitarChecks] = useState({ short: false, long: false });

  const scopeCanvasRef = useRef(null);
  const scopeTimerRef = useRef(null);
  const bottleTimerRef = useRef(null);
  const bottleSeqTimersRef = useRef([]);
  const guitarTimerRef = useRef(null);

  const clearAllTimers = () => {
    if (scopeTimerRef.current) {
      clearTimeout(scopeTimerRef.current);
      scopeTimerRef.current = null;
    }
    if (bottleTimerRef.current) {
      clearTimeout(bottleTimerRef.current);
      bottleTimerRef.current = null;
    }
    if (bottleSeqTimersRef.current.length > 0) {
      bottleSeqTimersRef.current.forEach((id) => clearTimeout(id));
      bottleSeqTimersRef.current = [];
    }
    if (guitarTimerRef.current) {
      clearTimeout(guitarTimerRef.current);
      guitarTimerRef.current = null;
    }
  };

  // Clear scheduled playback & visual timers on tab switch and unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
      setIsPlayingWave(false);
      setStruckBottle(null);
      setStringPlucked(false);
    };
  }, [subMode]);

  // Derived Decibels (40 dB to 105 dB)
  const decibels = Math.round(28 + loudness * 0.77);
  const isDangerDb = decibels >= 85;
  const guitarFreq = Math.round(160 + (100 - stringLength) * 4.4 + stringTension * 2.1);

  // Mission s1: heard low & high pitch
  useEffect(() => {
    if (pitchChecks.low && pitchChecks.high) {
      completeMission('s1');
    }
  }, [pitchChecks, completeMission]);

  // Mission s2: reached danger zone >=85 dB then safely lowered <=65 dB
  useEffect(() => {
    if (decibels >= 85 && !dbChecks.danger) {
      setDbChecks((prev) => ({ ...prev, danger: true }));
    } else if (dbChecks.danger && decibels <= 65 && !dbChecks.safeAfter) {
      setDbChecks((prev) => ({ ...prev, safeAfter: true }));
      completeMission('s2');
    }
  }, [decibels, dbChecks, completeMission]);

  // Mission s3: tapped >= 3 bottles AND plucked short & long guitar string
  useEffect(() => {
    if (
      Object.keys(tappedBottleIds).length >= 3 &&
      guitarChecks.short &&
      guitarChecks.long
    ) {
      completeMission('s3');
    }
  }, [tappedBottleIds, guitarChecks, completeMission]);

  // === DRAW REALISTIC OSCILLOSCOPE CANVAS ===
  useEffect(() => {
    if (subMode !== 'oscilloscope') return;
    const canvas = scopeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cy = H / 2;

    // Dark scientific oscilloscope chassis
    ctx.fillStyle = '#07151A';
    ctx.fillRect(0, 0, W, H);

    // === LEFT: REALISTIC SPEAKER WOOFER ===
    const spCx = 92;
    const spCy = cy;
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(22, 34, 140, H - 68, 18);
    ctx.fill();
    ctx.stroke();

    // Outer metallic ring
    const conePulse = isPlayingWave ? (loudness / 100) * 6 : 0;
    const coneGrad = ctx.createRadialGradient(spCx - 8, spCy - 8, 6, spCx, spCy, 50);
    coneGrad.addColorStop(0, '#475569');
    coneGrad.addColorStop(0.65, '#1E293B');
    coneGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.arc(spCx, spCy, 50 + conePulse * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isPlayingWave ? '#10B981' : '#64748B';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Center dome
    const domeGrad = ctx.createRadialGradient(spCx - 4, spCy - 4, 2, spCx, spCy, 18);
    domeGrad.addColorStop(0, '#94A3B8');
    domeGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.arc(spCx, spCy, 18 + conePulse * 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 11px Prompt, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ลำโพงกำเนิดเสียง', spCx, H - 46);

    // === CENTER: CRT OSCILLOSCOPE WAVE SCREEN ===
    const sx = 182;
    const sy = 26;
    const sw = 445;
    const sh = H - 52;

    const screenGrad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
    screenGrad.addColorStop(0, '#042F2E');
    screenGrad.addColorStop(1, '#022C22');
    ctx.fillStyle = screenGrad;
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, 14);
    ctx.fill();
    ctx.strokeStyle = '#14B8A6';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Grid lines
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.16)';
    ctx.lineWidth = 1;
    for (let gx = sx + 45; gx < sx + sw; gx += 45) {
      ctx.beginPath();
      ctx.moveTo(gx, sy);
      ctx.lineTo(gx, sy + sh);
      ctx.stroke();
    }
    for (let gy = sy + 36; gy < sy + sh; gy += 36) {
      ctx.beginPath();
      ctx.moveTo(sx, gy);
      ctx.lineTo(sx + sw, gy);
      ctx.stroke();
    }

    // Center equilibrium axis
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.4)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(sx + 8, cy);
    ctx.lineTo(sx + sw - 8, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Glowing Sine Wave (cycles strictly proportional to frequency, crest clear of top label)
    const cycles = (frequency / 220) * 2;
    const ampPx = 10 + (loudness / 100) * (sh * 0.3);

    ctx.strokeStyle = isDangerDb ? '#FB7185' : '#34D399';
    ctx.shadowColor = isDangerDb ? '#F43F5E' : '#10B981';
    ctx.shadowBlur = isPlayingWave ? 18 : 10;
    ctx.lineWidth = isPlayingWave ? 4 : 3;
    ctx.beginPath();
    for (let px = 0; px <= sw - 20; px += 2) {
      const t = px / (sw - 20);
      const y = cy - Math.sin(t * cycles * Math.PI * 2) * ampPx;
      if (px === 0) ctx.moveTo(sx + 10 + px, y);
      else ctx.lineTo(sx + 10 + px, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Screen annotations
    ctx.fillStyle = '#99F6E4';
    ctx.font = 'bold 11.5px Prompt, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`ความถี่: ${frequency} Hz (${frequency < 340 ? 'เสียงต่ำ-ทุ้ม' : frequency > 620 ? 'เสียงสูง-แหลม' : 'เสียงกลาง'})`, sx + 14, sy + 20);
    ctx.textAlign = 'right';
    ctx.fillText(`แอมพลิจูด: ${loudness}%`, sx + sw - 14, sy + 20);

    // === RIGHT: VERTICAL LED DECIBEL METER ===
    const mx = 648;
    const my = 26;
    const mw = 92;
    const mh = H - 52;

    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 11px Prompt, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('วัดเสียง (dB)', mx + mw / 2, my + 20);

    const segments = 12;
    const activeSegs = Math.max(1, Math.min(segments, Math.floor((decibels - 35) / 6.25) + 1));
    for (let i = 0; i < segments; i++) {
      const segY = my + mh - 44 - i * 13;
      const isLit = i < activeSegs;
      const segColor =
        i >= 8 ? '#EF4444' : i >= 6 ? '#F59E0B' : '#10B981';
      ctx.fillStyle = isLit ? segColor : '#1E293B';
      ctx.beginPath();
      ctx.roundRect(mx + 18, segY, mw - 36, 9, 3);
      ctx.fill();
    }

    ctx.fillStyle = isDangerDb ? '#FDA4AF' : '#6EE7B7';
    ctx.font = '800 18px Prompt, sans-serif';
    ctx.fillText(`${decibels} dB`, mx + mw / 2, my + mh - 12);
  }, [subMode, frequency, loudness, decibels, isDangerDb, isPlayingWave]);

  const handlePlayScopeTone = () => {
    playPhysicsTone({
      freq: frequency,
      volume: 0.04 + (loudness / 100) * 0.25,
      duration: 0.65,
      type: 'sine',
    });
    setIsPlayingWave(true);
    if (scopeTimerRef.current) clearTimeout(scopeTimerRef.current);
    scopeTimerRef.current = setTimeout(() => {
      setIsPlayingWave(false);
      scopeTimerRef.current = null;
    }, 650);

    if (frequency <= 300) setPitchChecks((p) => ({ ...p, low: true }));
    if (frequency >= 650) setPitchChecks((p) => ({ ...p, high: true }));
  };

  const handleStrikeBottle = (bottle) => {
    const freq = getBottleFreq(bottle.waterPct);
    playPhysicsTone({ freq, volume: 0.22, duration: 0.55, type: 'triangle' });
    setStruckBottle(bottle.id);
    setTappedBottleIds((prev) => ({ ...prev, [bottle.id]: true }));
    if (bottleTimerRef.current) clearTimeout(bottleTimerRef.current);
    bottleTimerRef.current = setTimeout(() => {
      setStruckBottle((cur) => (cur === bottle.id ? null : cur));
      bottleTimerRef.current = null;
    }, 320);
  };

  const handlePlayAllBottles = () => {
    // Synchronously unlock/resume AudioContext inside user click gesture (Safari/iOS)
    getSoundLabAudioCtx();
    bottleSeqTimersRef.current.forEach((id) => clearTimeout(id));
    bottleSeqTimersRef.current = bottles.map((b, idx) =>
      setTimeout(() => handleStrikeBottle(b), idx * 280)
    );
  };

  const handlePluckGuitar = () => {
    playPhysicsTone({ freq: guitarFreq, volume: 0.2, duration: 0.7, type: 'sawtooth' });
    setStringPlucked(true);
    if (guitarTimerRef.current) clearTimeout(guitarTimerRef.current);
    guitarTimerRef.current = setTimeout(() => {
      setStringPlucked(false);
      guitarTimerRef.current = null;
    }, 450);

    if (stringLength <= 45) setGuitarChecks((g) => ({ ...g, short: true }));
    if (stringLength >= 70) setGuitarChecks((g) => ({ ...g, long: true }));
  };

  return (
    <div className="space-y-5">
      {/* Sub-mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-card">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSubMode('oscilloscope')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
              subMode === 'oscilloscope'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
            }`}
          >
            <Activity className="w-4 h-4" />
            1. ออสซิลโลสโคป คลื่นเสียง & เดซิเบล
          </button>
          <button
            onClick={() => setSubMode('music')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition flex items-center gap-2 ${
              subMode === 'music'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
            }`}
          >
            <Music className="w-4 h-4" />
            2. ขวดน้ำดนตรี & สายกีตาร์ (เสียงสูง-ต่ำ)
          </button>
        </div>

        <div className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
          🎧 เปิดลำโพงเพื่อฟังเสียงทดลองจริง!
        </div>
      </div>

      {/* === SUB-MODE 1: OSCILLOSCOPE & DECIBELS === */}
      {subMode === 'oscilloscope' && (
        <div className="bg-white rounded-3xl border-2 border-emerald-200/80 shadow-lab overflow-hidden">
          <div
            className={`px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
              isDangerDb ? 'bg-rose-50 border-rose-200' : 'bg-emerald-50/70 border-emerald-100'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {isDangerDb ? (
                <ShieldAlert className="w-6 h-6 text-rose-600 shrink-0" />
              ) : (
                <ShieldCheck className="w-6 h-6 text-emerald-600 shrink-0" />
              )}
              <div>
                <div className="font-bold text-slate-900 text-sm sm:text-base">
                  ความถี่ {frequency} Hz • ความดัง {decibels} เดซิเบล (dB)
                </div>
                <div className={`text-xs font-body ${isDangerDb ? 'text-rose-700 font-bold' : 'text-slate-600'}`}>
                  {getDbComparison(decibels)}
                </div>
              </div>
            </div>

            <button
              onClick={handlePlayScopeTone}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 shadow-md shadow-emerald-600/25 active:scale-95 transition"
            >
              <Volume2 className="w-4 h-4" />
              ฟังเสียงคลื่นนี้!
            </button>
          </div>

          <div className="p-3 sm:p-4 bg-slate-950">
            <canvas
              ref={scopeCanvasRef}
              width={760}
              height={265}
              className="w-full h-auto rounded-2xl"
            />
          </div>

          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-slate-800">
                    ความถี่ — เสียงสูง-ต่ำ (Pitch)
                  </label>
                  <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg">
                    {frequency} Hz
                  </span>
                </div>
                <input
                  type="range"
                  min={220}
                  max={880}
                  step={10}
                  value={frequency}
                  onChange={(e) => setFrequency(Number(e.target.value))}
                  className="w-full lab-slider"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>220 Hz (ทุ้มต่ำ คลื่นห่าง)</span>
                  <span>440 Hz</span>
                  <span>880 Hz (แหลมสูง คลื่นถี่)</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-slate-800">
                    แอมพลิจูด — ความดัง-ค่อย (Loudness)
                  </label>
                  <span
                    className={`text-xs font-extrabold px-2.5 py-0.5 rounded-lg ${
                      isDangerDb ? 'bg-rose-100 text-rose-700' : 'bg-sky-50 text-sky-700'
                    }`}
                  >
                    {decibels} dB
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  step={1}
                  value={loudness}
                  onChange={(e) => setLoudness(Number(e.target.value))}
                  className="w-full lab-slider"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>เสียงค่อย (คลื่นเตี้ย)</span>
                  <span className="text-amber-600 font-bold">85 dB อันตราย</span>
                  <span>ดังมาก (คลื่นสูง)</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`px-2.5 py-1 rounded-full font-bold ${pitchChecks.low ? 'bg-emerald-100 text-emerald-800' : 'bg-white border border-slate-200 text-slate-500'}`}>
                {pitchChecks.low ? '✓' : '○'} ฟังเสียงต่ำ (&le; 300 Hz)
              </span>
              <span className={`px-2.5 py-1 rounded-full font-bold ${pitchChecks.high ? 'bg-emerald-100 text-emerald-800' : 'bg-white border border-slate-200 text-slate-500'}`}>
                {pitchChecks.high ? '✓' : '○'} ฟังเสียงสูง (&ge; 650 Hz)
              </span>
              <span className={`px-2.5 py-1 rounded-full font-bold ${dbChecks.danger ? 'bg-emerald-100 text-emerald-800' : 'bg-white border border-slate-200 text-slate-500'}`}>
                {dbChecks.danger ? '✓' : '○'} ทดสอบโซนอันตราย (&ge; 85 dB)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* === SUB-MODE 2: WATER BOTTLES & GUITAR STRING === */}
      {subMode === 'music' && (
        <div className="space-y-5">
          {/* Water Xylophone */}
          <div className="bg-white rounded-3xl border-2 border-emerald-200/80 shadow-lab p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  🍾 ขวดน้ำดนตรี 5 ใบ (คลิกที่ขวดเพื่อ "เคาะ" ฟังเสียง!)
                </h3>
                <p className="text-xs text-slate-600 font-body">
                  ปรับระดับน้ำแต่ละขวดแล้วลองเคาะเปรียบเทียบ — <strong>น้ำมาก = เสียงต่ำ • น้ำน้อย = เสียงสูง</strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setBottles(DEFAULT_BOTTLES)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                >
                  เรียงเสียง โด–ซอล
                </button>
                <button
                  onClick={handlePlayAllBottles}
                  className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> เล่นเรียงทุกขวด!
                </button>
              </div>
            </div>

            {/* 5 Realistic Glass Bottles */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
              {bottles.map((b) => {
                const freq = getBottleFreq(b.waterPct);
                const isStruck = struckBottle === b.id;
                return (
                  <div
                    key={b.id}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center space-y-2.5 transition ${
                      isStruck
                        ? 'border-emerald-500 bg-emerald-50 scale-[1.03] shadow-md'
                        : 'border-slate-200 bg-slate-50/60 hover:border-emerald-300'
                    }`}
                  >
                    {/* Clickable Glass Bottle SVG */}
                    <button
                      onClick={() => handleStrikeBottle(b)}
                      className="cursor-pointer focus:outline-none group"
                      title="คลิกเพื่อเคาะขวดฟังเสียง"
                    >
                      <svg viewBox="0 0 80 140" className="w-20 h-32">
                        <defs>
                          <linearGradient id={`glass-${b.id}`} x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="rgba(255,255,255,0.65)" />
                            <stop offset="30%" stopColor="rgba(224,242,254,0.22)" />
                            <stop offset="85%" stopColor="rgba(186,230,253,0.4)" />
                            <stop offset="100%" stopColor="rgba(148,163,184,0.35)" />
                          </linearGradient>
                          <linearGradient id={`water-${b.id}`} x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#38BDF8" />
                            <stop offset="50%" stopColor="#0EA5E9" />
                            <stop offset="100%" stopColor="#0284C7" />
                          </linearGradient>
                        </defs>
                        {/* Sound rings when struck */}
                        {isStruck && (
                          <circle cx="40" cy="85" r="34" fill="none" stroke="#10B981" strokeWidth="2.5" opacity="0.7" />
                        )}
                        {/* Water fill */}
                        <rect
                          x="18"
                          y={128 - b.waterPct * 0.85}
                          width="44"
                          height={b.waterPct * 0.85}
                          rx="5"
                          fill={`url(#water-${b.id})`}
                          opacity="0.88"
                        />
                        {/* Water top meniscus */}
                        <ellipse
                          cx="40"
                          cy={128 - b.waterPct * 0.85}
                          rx="22"
                          ry="3.5"
                          fill="#7DD3FC"
                        />
                        {/* Bottle outer glass silhouette */}
                        <path
                          d="M 31 12 L 49 12 L 49 34 L 62 50 L 62 126 Q 62 132 56 132 L 24 132 Q 18 132 18 126 L 18 50 L 31 34 Z"
                          fill={`url(#glass-${b.id})`}
                          stroke="#64748B"
                          strokeWidth="2.2"
                        />
                        {/* Rim */}
                        <rect x="29" y="8" width="22" height="5" rx="2" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
                        {/* Specular glass reflection */}
                        <path
                          d="M 24 54 L 24 122"
                          stroke="rgba(255,255,255,0.8)"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>

                    <div className="text-center">
                      <div className="text-xs font-bold text-slate-900">{b.label}</div>
                      <div className="text-[11px] font-extrabold text-emerald-700">
                        น้ำ {b.waterPct}% • {freq} Hz
                      </div>
                    </div>

                    <input
                      type="range"
                      min={10}
                      max={85}
                      step={5}
                      value={b.waterPct}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setBottles((prev) =>
                          prev.map((item) => (item.id === b.id ? { ...item, waterPct: val } : item))
                        );
                      }}
                      className="w-full lab-slider"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Plucked Guitar String Simulator */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  🎸 บอร์ดทดลองสายกีตาร์ (ปรับความยาวและความตึงของสาย)
                </h3>
                <p className="text-xs text-slate-600 font-body">
                  สายสั้นและตึงจะสั่นเร็ว → <strong>เสียงสูง</strong> • สายยาวและหย่อนจะสั่นช้า → <strong>เสียงต่ำ</strong>
                </p>
              </div>
              <button
                onClick={handlePluckGuitar}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold flex items-center gap-2 shadow-sm active:scale-95 transition"
              >
                <Volume2 className="w-4 h-4" />
                ดีดสายกีตาร์! ({guitarFreq} Hz)
              </button>
            </div>

            {/* Illustrated Wooden Soundboard SVG */}
            <svg viewBox="0 0 720 115" className="w-full h-auto rounded-2xl border border-amber-200">
              <defs>
                <linearGradient id="woodBoard" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D97706" />
                  <stop offset="50%" stopColor="#B45309" />
                  <stop offset="100%" stopColor="#78350F" />
                </linearGradient>
              </defs>
              <rect x="0" y="0" width="720" height="115" fill="url(#woodBoard)" />
              {/* Acoustic Soundhole */}
              <circle cx="515" cy="58" r="38" fill="#1C1917" stroke="#FDE68A" strokeWidth="4" />
              {/* Fretboard Nut (Right Fixed Bridge) */}
              <rect x="650" y="20" width="12" height="76" rx="4" fill="#F8FAFC" stroke="#334155" strokeWidth="2" />
              {/* Movable Left Fret Finger */}
              <rect
                x={650 - stringLength * 5.8 - 10}
                y="22"
                width="14"
                height="72"
                rx="5"
                fill="#38BDF8"
                stroke="#0369A1"
                strokeWidth="2"
              />
              {/* Vibrating Active String */}
              <path
                d={`M ${650 - stringLength * 5.8 + 4} 58 Q ${650 - stringLength * 2.9} ${
                  stringPlucked ? 32 : 58
                } 650 58`}
                fill="none"
                stroke="#FEF08A"
                strokeWidth={stringPlucked ? 4.5 : 3}
              />
              {stringPlucked && (
                <path
                  d={`M ${650 - stringLength * 5.8 + 4} 58 Q ${650 - stringLength * 2.9} 84 650 58`}
                  fill="none"
                  stroke="rgba(254, 240, 138, 0.55)"
                  strokeWidth="2.5"
                />
              )}
              {/* Muted left portion */}
              <line
                x1="36"
                y1="58"
                x2={650 - stringLength * 5.8 - 10}
                y2="58"
                stroke="rgba(254, 240, 138, 0.35)"
                strokeWidth="2.5"
              />
            </svg>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div className="flex justify-between text-xs font-bold text-slate-800 mb-1.5">
                  <span>ความยาวสายที่สั่น (สั้น ↔ ยาว)</span>
                  <span className="text-amber-700">{stringLength} ซม.</span>
                </div>
                <input
                  type="range"
                  min={25}
                  max={95}
                  step={5}
                  value={stringLength}
                  onChange={(e) => setStringLength(Number(e.target.value))}
                  className="w-full lab-slider lab-slider-amber"
                />
              </div>
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                <div className="flex justify-between text-xs font-bold text-slate-800 mb-1.5">
                  <span>ความตึงของสาย (หย่อน ↔ ตึง)</span>
                  <span className="text-amber-700">{stringTension}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={stringTension}
                  onChange={(e) => setStringTension(Number(e.target.value))}
                  className="w-full lab-slider lab-slider-amber"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2 font-body">
              <Info className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                ความคืบหน้าภารกิจดนตรี: เคาะขวดน้ำแล้ว {Object.keys(tappedBottleIds).length}/3 ใบ • ดีดสายสั้น ({guitarChecks.short ? '✓' : '○'}) • ดีดสายยาว ({guitarChecks.long ? '✓' : '○'})
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
