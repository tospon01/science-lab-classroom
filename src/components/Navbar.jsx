import React, { useEffect, useState } from 'react';
import {
  Atom,
  Volume2,
  VolumeX,
  GraduationCap,
  UserCircle2,
  Home,
  X,
  UserPlus,
  Check,
} from 'lucide-react';
import { useLab } from '../context/LabContext';
import { GRADES } from '../data/curriculum';

export default function Navbar({ view, onGoHome, onOpenTeacher }) {
  const {
    currentStudent,
    students,
    muted,
    toggleMute,
    updateCurrentStudentProfile,
    addOrSwitchStudent,
    switchStudentById,
    triggerSound,
  } = useLab();

  const [profileOpen, setProfileOpen] = useState(false);
  const [creatingNew, setCreatingNew] = useState(false);
  const [nameInput, setNameInput] = useState(currentStudent?.name || '');
  const [numberInput, setNumberInput] = useState(currentStudent?.number || '');
  const [gradeInput, setGradeInput] = useState(currentStudent?.grade || 'ป.5');

  useEffect(() => {
    if (!profileOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [profileOpen]);

  const openModal = () => {
    triggerSound('click');
    setCreatingNew(false);
    setNameInput(currentStudent?.name || '');
    setNumberInput(currentStudent?.number || '');
    setGradeInput(currentStudent?.grade || 'ป.5');
    setProfileOpen(true);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    triggerSound('success');
    if (creatingNew) {
      addOrSwitchStudent({ name: nameInput, number: numberInput, grade: gradeInput });
    } else {
      updateCurrentStudentProfile({ name: nameInput, number: numberInput, grade: gradeInput });
    }
    setProfileOpen(false);
  };

  return (
    <>
      <header className="no-print sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <button
            onClick={() => {
              triggerSound('click');
              onGoHome();
            }}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-sky-500/25 group-hover:scale-105 transition">
              <Atom className="w-6 h-6" />
            </div>
            <div>
              <div className="font-extrabold text-slate-900 text-base sm:text-lg leading-tight tracking-tight">
                วิทย์คิดสนุก <span className="text-sky-600">Lab</span>
              </div>
              <div className="text-[11px] font-medium text-slate-500 hidden sm:block">
                ห้องเรียนทดลองฟิสิกส์ประถม ป.1–ป.6
              </div>
            </div>
          </button>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {view !== 'lobby' && (
              <button
                onClick={() => {
                  triggerSound('click');
                  onGoHome();
                }}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition"
              >
                <Home className="w-4 h-4" />
                <span className="hidden md:inline">หน้าห้องแล็บ</span>
              </button>
            )}

            {/* Student Profile Pill */}
            <button
              onClick={openModal}
              className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 flex items-center gap-2 transition"
              title="เปลี่ยนชื่อ / โปรไฟล์นักเรียน"
            >
              <UserCircle2 className="w-5 h-5 text-sky-600 shrink-0" />
              <div className="text-left leading-tight hidden sm:block">
                <div className="text-xs font-bold max-w-[140px] truncate">{currentStudent.name}</div>
                <div className="text-[10px] text-sky-700 font-semibold">
                  ชั้น {currentStudent.grade} • เลขที่ {currentStudent.number}
                </div>
              </div>
              <span className="sm:hidden text-xs font-bold">{currentStudent.grade}</span>
            </button>

            {/* Sound Mute Toggle */}
            <button
              type="button"
              onClick={toggleMute}
              title={muted ? 'เปิดเสียงเอฟเฟกต์' : 'ปิดเสียงเอฟเฟกต์'}
              aria-label={muted ? 'เปิดเสียงเอฟเฟกต์' : 'ปิดเสียงเอฟเฟกต์'}
              aria-pressed={!muted}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition shrink-0"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* Teacher Mode Button */}
            <button
              type="button"
              onClick={() => {
                triggerSound('click');
                onOpenTeacher();
              }}
              className={`px-2.5 sm:px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition shrink-0 ${
                view === 'teacher'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                  : 'bg-slate-900 hover:bg-slate-800 text-white shadow-sm'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">โหมดครูผู้สอน</span>
              <span className="sm:hidden">ครู</span>
            </button>
          </div>
        </div>
      </header>

      {/* Student Profile Modal */}
      {profileOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setProfileOpen(false);
          }}
          className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-modal-title"
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 id="profile-modal-title" className="text-lg font-extrabold text-slate-900">
                {creatingNew ? 'เพิ่มโปรไฟล์นักเรียนใหม่' : 'โปรไฟล์นักเรียนที่กำลังใช้งาน'}
              </h2>
              <button
                type="button"
                aria-label="ปิดหน้าต่างโปรไฟล์"
                onClick={() => setProfileOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ชื่อ - นามสกุล</label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="เช่น ด.ช. กล้าหาญ ใจดี"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ระดับชั้น</label>
                  <select
                    value={gradeInput}
                    onChange={(e) => setGradeInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                  >
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        ประถมศึกษาปีที่ {g.replace('ป.', '')} ({g})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">เลขที่</label>
                  <input
                    type="text"
                    value={numberInput}
                    onChange={(e) => setNumberInput(e.target.value)}
                    placeholder="เช่น 12"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 gap-2">
                {!creatingNew ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingNew(true);
                      setNameInput('');
                      setNumberInput('');
                    }}
                    className="text-xs font-bold text-sky-700 hover:text-sky-800 flex items-center gap-1"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> เพิ่มนักเรียนคนใหม่
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingNew(false);
                      setNameInput(currentStudent.name);
                      setNumberInput(currentStudent.number);
                      setGradeInput(currentStudent.grade || 'ป.5');
                    }}
                    className="text-xs font-bold text-slate-500 hover:text-slate-700"
                  >
                    ← กลับไปแก้ไขคนปัจจุบัน
                  </button>
                )}

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Check className="w-4 h-4" />
                  {creatingNew ? 'สร้างและเข้าใช้งาน' : 'บันทึกข้อมูล'}
                </button>
              </div>
            </form>

            {/* Quick Student Switcher */}
            {!creatingNew && students.length > 1 && (
              <div className="mt-5 pt-4 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-500 mb-2">
                  หรือสลับผู้เรียนที่อยู่ในเครื่องนี้:
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                  {students.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        triggerSound('click');
                        switchStudentById(s.id);
                        setProfileOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between transition ${
                        s.id === currentStudent.id
                          ? 'bg-sky-50 border border-sky-200 text-sky-900 font-bold'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <span>
                        {s.name} ({s.grade} เลขที่ {s.number})
                      </span>
                      {s.id === currentStudent.id && (
                        <span className="text-[10px] bg-sky-600 text-white px-2 py-0.5 rounded-full">
                          ใช้งานอยู่
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
