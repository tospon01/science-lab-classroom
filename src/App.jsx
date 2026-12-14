import React, { useState } from 'react';
import { LabProvider } from './context/LabContext';
import Navbar from './components/Navbar';
import HomeLobby from './components/HomeLobby';
import LabWorkspace from './components/LabWorkspace';
import TeacherDashboard from './components/teacher/TeacherDashboard';

function AppShell() {
  const [view, setView] = useState('lobby'); // 'lobby' | 'lab' | 'teacher'
  const [activeLabId, setActiveLabId] = useState('circuits');
  const [activeStep, setActiveStep] = useState('lab'); // 'pretest' | 'lab' | 'posttest'

  const handleSelectLab = (labId, step = 'lab') => {
    setActiveLabId(labId);
    setActiveStep(step);
    setView('lab');
    window.scrollTo(0, 0);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 print:bg-white print:min-h-0">
      <Navbar
        view={view}
        onGoHome={() => {
          setView('lobby');
          window.scrollTo(0, 0);
        }}
        onOpenTeacher={() => {
          setView('teacher');
          window.scrollTo(0, 0);
        }}
      />

      <div className="flex-1">
        {view === 'lobby' && (
          <HomeLobby
            onSelectLab={handleSelectLab}
            onOpenTeacher={() => {
              setView('teacher');
              window.scrollTo(0, 0);
            }}
          />
        )}

        {view === 'lab' && (
          <LabWorkspace
            labId={activeLabId}
            activeStep={activeStep}
            onChangeStep={setActiveStep}
            onBack={() => {
              setView('lobby');
              window.scrollTo(0, 0);
            }}
          />
        )}

        {view === 'teacher' && (
          <TeacherDashboard
            onExit={() => {
              setView('lobby');
              window.scrollTo(0, 0);
            }}
          />
        )}
      </div>

      <footer className="no-print border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div>
            <strong>วิทย์คิดสนุก Lab</strong> — ห้องเรียนทดลองฟิสิกส์ประถมศึกษา ป.1–ป.6 (ตรงหลักสูตร สสวท.)
          </div>
          <div>รองรับการใช้งานบนคอมพิวเตอร์ แท็บเล็ต และมือถือ • บันทึกข้อมูลอัตโนมัติ</div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <LabProvider>
      <AppShell />
    </LabProvider>
  );
}
