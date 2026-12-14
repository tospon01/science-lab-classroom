import React, { useState } from 'react';
import {
  Zap,
  Gauge,
  Sun,
  Magnet,
  Volume2,
  FlaskConical,
  ClipboardCheck,
  Award,
  ArrowRight,
  GraduationCap,
  CheckCircle2,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import { LABS, GRADES } from '../data/curriculum';
import { useLab } from '../context/LabContext';

const ICON_MAP = {
  Zap,
  Gauge,
  Sun,
  Magnet,
  Volume2,
};

export default function HomeLobby({ onSelectLab, onOpenTeacher }) {
  const { currentStudent, quizzes, triggerSound } = useLab();
  const [gradeFilter, setGradeFilter] = useState('all');

  const totalMissions = LABS.reduce((sum, l) => sum + l.missions.length, 0);
  const doneMissions = currentStudent.completedMissions.length;
  const totalPostDone = LABS.filter((l) => currentStudent.scores?.[l.id]?.post !== undefined).length;

  const filteredLabs =
    gradeFilter === 'all'
      ? LABS
      : LABS.filter((l) => l.recommendedGrades.includes(gradeFilter));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-6 sm:p-9 shadow-lab">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute right-20 -bottom-16 w-48 h-48 rounded-full bg-amber-300/20 blur-2xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              ตรงหลักสูตรวิทยาศาสตร์ สสวท. ระดับประถมศึกษา (ป.1–ป.6)
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
              ยินดีต้อนรับสู่ห้องทดลองฟิสิกส์เสมือนจริง!
            </h1>
            <p className="text-sky-100 text-sm sm:text-base max-w-2xl font-body leading-relaxed">
              สวัสดี <strong>{currentStudent.name}</strong> ({currentStudent.grade}) — ครบทั้ง 5 สถานีฟิสิกส์ประถม:
              ต่อวงจรไฟฟ้าอิสระ, แรงเสียดทาน, แสงและเงา, แม่เหล็ก-แรงโน้มถ่วง และคลื่นเสียง-ดนตรีวิทย์ พร้อมสอบวัดผลก่อน-หลังเรียน!
            </p>

            {/* 3-Step Journey Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-2 text-xs font-bold">
              <span className="px-3 py-1.5 rounded-xl bg-white/15 border border-white/20">
                1. ทำแบบทดสอบก่อนเรียน
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-sky-200 hidden sm:inline" />
              <span className="px-3 py-1.5 rounded-xl bg-white/15 border border-white/20">
                2. ทดลองในห้องแล็บ + ทำภารกิจ
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-sky-200 hidden sm:inline" />
              <span className="px-3 py-1.5 rounded-xl bg-white/15 border border-white/20">
                3. ทดสอบหลังเรียน + ดูเฉลยเหตุผล
              </span>
            </div>
          </div>

          {/* Student Progress Mini Card */}
          <div className="lg:col-span-4 bg-white/15 backdrop-blur-md border border-white/25 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-100">ความก้าวหน้าของคุณ</span>
              <Award className="w-5 h-5 text-amber-300" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/15 rounded-xl p-3">
                <div className="text-[11px] text-sky-100">ภารกิจทดลอง</div>
                <div className="text-2xl font-extrabold">
                  {doneMissions}/{totalMissions}
                </div>
              </div>
              <div className="bg-white/15 rounded-xl p-3">
                <div className="text-[11px] text-sky-100">สอบหลังเรียนแล้ว</div>
                <div className="text-2xl font-extrabold">
                  {totalPostDone}/{LABS.length} บท
                </div>
              </div>
            </div>
            <div className="w-full h-2.5 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-300 rounded-full transition-all duration-500"
                style={{
                  width: `${
                    totalMissions > 0
                      ? Math.min(100, Math.round((doneMissions / totalMissions) * 100))
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Station Filter Header */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2">
              <FlaskConical className="w-6 h-6 text-sky-600" />
              เลือกสถานีการทดลองฟิสิกส์
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-body">
              คลิกเข้าสถานีเพื่อทำแบบทดสอบก่อนเรียน ลงมือทดลองจริง และวัดผลหลังเรียน
            </p>
          </div>

          {/* Grade Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
            <button
              onClick={() => {
                triggerSound('click');
                setGradeFilter('all');
              }}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                gradeFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              ทุกชั้น (ป.1–ป.6)
            </button>
            {GRADES.map((g) => (
              <button
                key={g}
                onClick={() => {
                  triggerSound('click');
                  setGradeFilter(g);
                }}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition ${
                  gradeFilter === g
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Lab Cards Grid */}
        {filteredLabs.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-2">
            <div className="text-slate-600 font-bold">
              ชั้น {gradeFilter} สามารถเข้าลองเล่นทุกสถานีในโหมด "ทุกชั้น" ได้เลยครับ!
            </div>
            <button
              onClick={() => setGradeFilter('all')}
              className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-bold"
            >
              แสดงสถานีทดลองทั้งหมด
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLabs.map((lab) => {
              const Icon = ICON_MAP[lab.iconName] || FlaskConical;
              const labScore = currentStudent.scores?.[lab.id] || {};
              const qCount = (quizzes[lab.id] || []).length;
              const preTotal = labScore.preTotal ?? labScore.total ?? qCount;
              const postTotal = labScore.postTotal ?? labScore.total ?? qCount;
              const labMissionsDone = lab.missions.filter((m) =>
                currentStudent.completedMissions.includes(m.id)
              ).length;

              return (
                <div
                  key={lab.id}
                  className="bg-white rounded-3xl border border-slate-200/90 shadow-card hover:shadow-lab hover:-translate-y-1 transition-all flex flex-col overflow-hidden"
                >
                  {/* Card Top Header */}
                  <div className={`p-5 bg-gradient-to-br ${lab.accentBg} text-white relative`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30">
                        <Icon className="w-7 h-7 text-white" />
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-sm text-xs font-bold border border-white/25">
                        แนะนำ {lab.gradeRange}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold mt-4 leading-snug">{lab.title}</h3>
                    <p className="text-white/90 text-xs mt-1 font-body">{lab.subtitle}</p>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <BookOpen className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-semibold">มาตรฐาน {lab.standardCode}</span>
                      </div>

                      {/* Mini Progress Indicators */}
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                          <div className="text-[10px] text-slate-500 font-semibold">ก่อนเรียน</div>
                          <div className="text-sm font-extrabold text-slate-800 mt-0.5">
                            {labScore.pre !== undefined ? `${labScore.pre}/${preTotal}` : '—'}
                          </div>
                        </div>
                        <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                          <div className="text-[10px] text-slate-500 font-semibold">ภารกิจแล็บ</div>
                          <div className="text-sm font-extrabold text-emerald-700 mt-0.5">
                            {labMissionsDone}/{lab.missions.length}
                          </div>
                        </div>
                        <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                          <div className="text-[10px] text-slate-500 font-semibold">หลังเรียน</div>
                          <div className="text-sm font-extrabold text-sky-700 mt-0.5">
                            {labScore.post !== undefined ? `${labScore.post}/${postTotal}` : '—'}
                          </div>
                        </div>
                      </div>

                      {/* Mission preview */}
                      <div className="space-y-1.5 pt-1">
                        {lab.missions.map((m) => {
                          const done = currentStudent.completedMissions.includes(m.id);
                          return (
                            <div
                              key={m.id}
                              className="flex items-center gap-2 text-xs text-slate-600 font-body"
                            >
                              <CheckCircle2
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  done ? 'text-emerald-500' : 'text-slate-300'
                                }`}
                              />
                              <span className={done ? 'line-through text-slate-400' : ''}>
                                {m.title}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <button
                        onClick={() => {
                          triggerSound('click');
                          onSelectLab(lab.id, 'pretest');
                        }}
                        className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <ClipboardCheck className="w-4 h-4" />
                        ทดสอบก่อนเรียน
                      </button>
                      <button
                        onClick={() => {
                          triggerSound('click');
                          onSelectLab(lab.id, 'lab');
                        }}
                        className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-sky-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
                      >
                        เข้าห้องทดลอง
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Teacher Mode Spotlight Banner */}
      <section className="bg-gradient-to-r from-indigo-50 via-white to-sky-50 rounded-3xl border border-indigo-200/80 p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-card">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-indigo-600/20">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-slate-900 text-base sm:text-lg">
              สำหรับคุณครูผู้สอน — แดชบอร์ดภาพรวม คลังข้อสอบ และสร้างใบงานพิมพ์ A4
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 font-body mt-0.5">
              ติดตามคะแนนก่อน-หลังเรียนของนักเรียนทุกคน วิเคราะห์ข้อที่ตอบผิดบ่อย เพิ่มโจทย์ท้าทาย และพิมพ์ใบงานการทดลอง สสวท. พร้อมเฉลยได้ในคลิกเดียว
            </p>
          </div>
        </div>
        <button
          onClick={() => {
            triggerSound('click');
            onOpenTeacher();
          }}
          className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center gap-2 shrink-0 shadow-md shadow-indigo-600/25 transition"
        >
          เปิดโหมดครูผู้สอน
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    </main>
  );
}
