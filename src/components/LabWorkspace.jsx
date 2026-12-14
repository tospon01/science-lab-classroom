import React from 'react';
import {
  ArrowLeft,
  ClipboardList,
  FlaskConical,
  Award,
  CheckCircle2,
  Circle,
  BookOpen,
  Megaphone,
  ArrowRight,
} from 'lucide-react';
import { LABS } from '../data/curriculum';
import { useLab } from '../context/LabContext';
import CircuitLab from './labs/CircuitLab';
import ForcesLab from './labs/ForcesLab';
import OpticsLab from './labs/OpticsLab';
import MagnetsLab from './labs/MagnetsLab';
import SoundLab from './labs/SoundLab';
import QuizEngine from './QuizEngine';

export default function LabWorkspace({ labId, activeStep, onChangeStep, onBack }) {
  // activeStep: 'pretest' | 'lab' | 'posttest'
  const { currentStudent, customChallenges, quizzes, triggerSound } = useLab();
  const lab = LABS.find((l) => l.id === labId) || LABS[0];
  const labScore = currentStudent.scores?.[lab.id] || {};
  const qCount = (quizzes[lab.id] || []).length;
  const preTotal = labScore.preTotal ?? labScore.total ?? qCount;
  const postTotal = labScore.postTotal ?? labScore.total ?? qCount;
  const teacherMissions = customChallenges[lab.id] || [];

  const completedInLab = lab.missions.filter((m) =>
    currentStudent.completedMissions.includes(m.id)
  ).length;

  const steps = [
    {
      id: 'pretest',
      num: 1,
      label: 'ทดสอบก่อนเรียน',
      sub: labScore.pre !== undefined ? `${labScore.pre}/${preTotal} คะแนน` : 'ยังไม่ทำ',
      done: labScore.pre !== undefined,
      icon: ClipboardList,
    },
    {
      id: 'lab',
      num: 2,
      label: 'ลงมือทดลองในแล็บ',
      sub: `ภารกิจ ${completedInLab}/${lab.missions.length}`,
      done: completedInLab === lab.missions.length,
      icon: FlaskConical,
    },
    {
      id: 'posttest',
      num: 3,
      label: 'ทดสอบหลังเรียน + เฉลย',
      sub: labScore.post !== undefined ? `${labScore.post}/${postTotal} คะแนน` : 'วัดพัฒนาการ',
      done: labScore.post !== undefined,
      icon: Award,
    },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Breadcrumb + Lab Title + 3-Step Learning Stepper */}
      <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                triggerSound('click');
                onBack();
              }}
              className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition shrink-0"
              title="กลับหน้าห้องแล็บหลัก"
              aria-label="กลับหน้าห้องแล็บหลัก"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900">{lab.title}</h1>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${lab.badgeBg}`}>
                  {lab.gradeRange} • {lab.standardCode}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 font-body">{lab.subtitle}</p>
            </div>
          </div>
        </div>

        {/* 3-Step Learning Journey Stepper */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {steps.map((s) => {
            const StepIcon = s.icon;
            const isActive = activeStep === s.id;
            return (
              <button
                key={s.id}
                onClick={() => {
                  triggerSound('click');
                  onChangeStep(s.id);
                }}
                className={`p-3 rounded-2xl border-2 text-left flex items-center gap-3 transition ${
                  isActive
                    ? 'border-sky-500 bg-sky-50/80 shadow-sm'
                    : s.done
                    ? 'border-emerald-200 bg-emerald-50/40 hover:border-emerald-300'
                    : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-extrabold ${
                    isActive
                      ? 'bg-sky-600 text-white'
                      : s.done
                      ? 'bg-emerald-500 text-white'
                      : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  {s.done && !isActive ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <StepIcon className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    {s.num}. {s.label}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500">{s.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area by Step */}
      {activeStep === 'pretest' && (
        <QuizEngine
          key={`${lab.id}-pre-${currentStudent.id}`}
          lab={lab}
          mode="pre"
          onGoToLab={() => onChangeStep('lab')}
          onGoToPostTest={() => onChangeStep('posttest')}
        />
      )}

      {activeStep === 'posttest' && (
        <QuizEngine
          key={`${lab.id}-post-${currentStudent.id}`}
          lab={lab}
          mode="post"
          onGoToLab={() => onChangeStep('lab')}
          onGoToPostTest={() => onChangeStep('posttest')}
        />
      )}

      {activeStep === 'lab' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Interactive Lab Simulator (Left/Main 8-9 cols) */}
          <div className="xl:col-span-9">
            {lab.id === 'circuits' && <CircuitLab />}
            {lab.id === 'forces' && <ForcesLab />}
            {lab.id === 'optics' && <OpticsLab />}
            {lab.id === 'magnets' && <MagnetsLab />}
            {lab.id === 'sound' && <SoundLab />}
          </div>

          {/* Right Sidebar: Guided Missions + Teacher Challenges + Key Takeaways */}
          <aside className="xl:col-span-3 space-y-5">
            {/* Guided Lab Missions */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-card space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                  🎯 ภารกิจนักวิทยาศาสตร์
                </h2>
                <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {completedInLab}/{lab.missions.length} สำเร็จ
                </span>
              </div>

              <div className="space-y-2.5">
                {lab.missions.map((m) => {
                  const done = currentStudent.completedMissions.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className={`p-3 rounded-2xl border transition ${
                        done
                          ? 'bg-emerald-50 border-emerald-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-bold ${
                              done ? 'text-emerald-900' : 'text-slate-900'
                            }`}
                          >
                            {m.title}
                          </div>
                          <p className="text-[11px] text-slate-600 font-body mt-0.5 leading-relaxed">
                            {m.desc}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={() => {
                  triggerSound('click');
                  onChangeStep('posttest');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                ทดลองเสร็จแล้ว → ทำแบบทดสอบหลังเรียน
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Custom Challenges from Teacher */}
            {teacherMissions.length > 0 && (
              <div className="bg-indigo-50/90 rounded-3xl border border-indigo-200 p-4 space-y-2.5">
                <div className="text-xs font-extrabold text-indigo-900 flex items-center gap-1.5">
                  <Megaphone className="w-4 h-4 text-indigo-600" />
                  โจทย์พิเศษจากคุณครู
                </div>
                {teacherMissions.map((tc) => (
                  <div key={tc.id} className="bg-white p-3 rounded-2xl border border-indigo-100">
                    <div className="text-xs font-bold text-indigo-950">{tc.title}</div>
                    <p className="text-[11px] text-slate-600 font-body mt-1 leading-relaxed">
                      {tc.desc}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Key Scientific Takeaways */}
            <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-card space-y-3">
              <h2 className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-sky-600" />
                สรุปหลักการวิทย์น่ารู้
              </h2>
              <div className="space-y-3">
                {lab.keyTakeaways.map((item, i) => (
                  <div key={i} className="border-l-2 border-sky-400 pl-3">
                    <div className="text-xs font-bold text-slate-800">{item.title}</div>
                    <p className="text-[11px] text-slate-600 font-body mt-0.5 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
