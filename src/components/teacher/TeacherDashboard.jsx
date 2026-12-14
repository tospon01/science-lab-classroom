import React, { useState } from 'react';
import {
  GraduationCap,
  BarChart3,
  Edit3,
  FileText,
  Lock,
  ArrowLeft,
  Unlock,
} from 'lucide-react';
import OverviewTab from './OverviewTab';
import QuizManagerTab from './QuizManagerTab';
import WorksheetBuilderTab from './WorksheetBuilderTab';
import { useLab } from '../../context/LabContext';

export default function TeacherDashboard({ onExit }) {
  const { triggerSound } = useLab();
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'quizzes' | 'worksheet'

  const handleUnlock = (e) => {
    e.preventDefault();
    if (pin.trim() === '1234') {
      triggerSound('success');
      setUnlocked(true);
      setPinError(false);
    } else {
      triggerSound('error');
      setPinError(true);
    }
  };

  if (!unlocked) {
    return (
      <main className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-lab p-7 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">เข้าสู่โหมดครูผู้สอน</h1>
            <p className="text-xs sm:text-sm text-slate-500 font-body mt-1">
              กรอกรหัสผ่านครูเพื่อดูคะแนนภาพรวม จัดการคลังข้อสอบ และสร้างใบงานพิมพ์ PDF
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-3">
            <label htmlFor="teacher-pin-input" className="sr-only">
              รหัสผ่านครู
            </label>
            <input
              id="teacher-pin-input"
              aria-label="รหัสผ่านครู"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setPinError(false);
              }}
              placeholder="รหัสผ่านครู (ค่าเริ่มต้น: 1234)"
              className={`w-full px-4 py-3 rounded-xl border text-center text-lg font-bold tracking-widest focus:outline-none focus:ring-2 ${
                pinError
                  ? 'border-rose-400 focus:ring-rose-300 bg-rose-50'
                  : 'border-slate-300 focus:ring-indigo-400'
              }`}
            />
            {pinError && (
              <div className="text-xs font-bold text-rose-600">
                รหัสผ่านไม่ถูกต้อง (รหัสเริ่มต้นสำหรับทดลองคือ 1234)
              </div>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition"
            >
              ปลดล็อกโหมดครูผู้สอน
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              onClick={onExit}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> กลับหน้าห้องแล็บ
            </button>
            <button
              onClick={() => {
                triggerSound('success');
                setUnlocked(true);
              }}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              <Unlock className="w-3.5 h-3.5" /> เข้าทดลองทันที (Demo)
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 print:p-0 print:m-0 print:max-w-none print:space-y-0">
      {/* Teacher Header & Tabs (Hidden on Print) */}
      <div className="no-print bg-white rounded-3xl border border-indigo-200/80 p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                ศูนย์ควบคุมครูผู้สอน (Teacher Mode)
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-body">
                ดูผลสัมฤทธิ์ก่อน-หลังเรียน ปรับแต่งคลังข้อสอบ มอบหมายโจทย์ และพิมพ์ใบงาน A4
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              triggerSound('click');
              onExit();
            }}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" /> กลับโหมดนักเรียน
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            { id: 'overview', label: 'ภาพรวมห้องเรียน & คะแนน', icon: BarChart3 },
            { id: 'quizzes', label: 'คลังข้อสอบ & โจทย์พิเศษ', icon: Edit3 },
            { id: 'worksheet', label: 'สร้างใบงานการทดลอง (พิมพ์ A4)', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  triggerSound('click');
                  setActiveTab(tab.id);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      {activeTab === 'overview' && <OverviewTab />}
      {activeTab === 'quizzes' && <QuizManagerTab />}
      {activeTab === 'worksheet' && <WorksheetBuilderTab />}
    </main>
  );
}
