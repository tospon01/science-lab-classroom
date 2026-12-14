import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { INITIAL_SAMPLE_STUDENTS } from '../data/curriculum';
import { DEFAULT_QUIZZES } from '../data/defaultQuizzes';
import { playTone } from '../utils/sound';

const STORAGE_KEY = 'scilab_kids_physics_v1';

const DEFAULT_CURRENT_STUDENT = {
  id: 'stu-active-1',
  name: 'ด.ช. น้องวิทย์ นักทดลอง',
  number: '12',
  grade: 'ป.5',
  isSample: false,
  scores: {},
  completedMissions: [],
  lastActive: 'กำลังใช้งาน',
};

const DEFAULT_CUSTOM_CHALLENGES = {
  circuits: [
    {
      id: 'tc-1',
      title: 'โจทย์ท้าทายจากคุณครู: โรงเรียนไฟดับ!',
      desc: 'ลองต่อวงจรแบบขนานด้วยถ่าน 2 ก้อน แล้วปิดสวิตช์ทดสอบดูว่าถ้าหลอดที่ 1 ดับ หลอดที่ 2 ยังสว่างไหม แล้วจดคำตอบลงสมุด',
      createdBy: 'ครูวิทยาศาสตร์',
    },
  ],
  forces: [],
  optics: [],
  magnets: [],
  sound: [],
};

const SAMPLE_STUDENT_BY_ID = Object.fromEntries(
  INITIAL_SAMPLE_STUDENTS.map((s) => [s.id, s])
);

function sanitizeStudent(s) {
  const baseScores = s && typeof s.scores === 'object' && s.scores !== null ? s.scores : {};
  const baseMissions = Array.isArray(s?.completedMissions) ? s.completedMissions : [];

  if (s?.isSample && SAMPLE_STUDENT_BY_ID[s.id]) {
    const sample = SAMPLE_STUDENT_BY_ID[s.id];
    const mergedScores = { ...sample.scores };
    Object.entries(baseScores).forEach(([labId, sc]) => {
      if (sc && typeof sc === 'object') {
        mergedScores[labId] = sc;
      }
    });
    return {
      ...sample,
      ...s,
      scores: mergedScores,
      completedMissions: Array.from(new Set([...baseMissions, ...sample.completedMissions])),
    };
  }

  return {
    ...s,
    name: typeof s?.name === 'string' && s.name.trim() ? s.name : 'นักเรียน',
    number: s?.number !== undefined && s?.number !== null ? String(s.number) : '-',
    grade: s?.grade || 'ป.5',
    scores: baseScores,
    completedMissions: baseMissions,
  };
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const rawStudents = Array.isArray(parsed.students)
        ? parsed.students.filter(
            (s) => s && typeof s === 'object' && typeof s.id === 'string' && s.id.trim() !== ''
          )
        : [];
      const students =
        rawStudents.length > 0
          ? rawStudents.map(sanitizeStudent)
          : [DEFAULT_CURRENT_STUDENT, ...INITIAL_SAMPLE_STUDENTS];
      const hasCurrent = students.some((s) => s.id === parsed.currentStudentId);
      const currentStudentId = hasCurrent ? parsed.currentStudentId : students[0].id;

      return {
        currentStudentId,
        students,
        quizzes: { ...DEFAULT_QUIZZES, ...(parsed.quizzes || {}) },
        customChallenges: { ...DEFAULT_CUSTOM_CHALLENGES, ...(parsed.customChallenges || {}) },
        muted: parsed.muted !== undefined ? Boolean(parsed.muted) : true,
      };
    }
  } catch {
    // fallback cleanly
  }
  return {
    currentStudentId: DEFAULT_CURRENT_STUDENT.id,
    students: [DEFAULT_CURRENT_STUDENT, ...INITIAL_SAMPLE_STUDENTS],
    quizzes: DEFAULT_QUIZZES,
    customChallenges: DEFAULT_CUSTOM_CHALLENGES,
    muted: true,
  };
}

const LabContext = createContext(null);

export function LabProvider({ children }) {
  const [state, setState] = useState(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const currentStudent =
    state.students.find((s) => s.id === state.currentStudentId) || state.students[0];

  const prevMissionStateRef = useRef({
    studentId: currentStudent.id,
    count: currentStudent.completedMissions.length,
  });

  useEffect(() => {
    const prev = prevMissionStateRef.current;
    const currCount = currentStudent.completedMissions.length;
    if (prev.studentId === currentStudent.id && currCount > prev.count) {
      playTone('success', state.muted);
    }
    prevMissionStateRef.current = {
      studentId: currentStudent.id,
      count: currCount,
    };
  }, [currentStudent.id, currentStudent.completedMissions.length, state.muted]);

  const triggerSound = useCallback(
    (type) => {
      playTone(type, state.muted);
    },
    [state.muted]
  );

  const toggleMute = useCallback(() => {
    setState((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const updateCurrentStudentProfile = ({ name, number, grade }) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === prev.currentStudentId
          ? {
              ...s,
              name: name.trim() || s.name,
              number: number.trim() || s.number,
              grade: grade || s.grade,
              lastActive: 'กำลังใช้งาน',
            }
          : s
      ),
    }));
  };

  const addOrSwitchStudent = ({ name, number, grade }) => {
    const newId = `stu-${Date.now()}`;
    const newStu = {
      id: newId,
      name: name.trim() || 'นักเรียนใหม่',
      number: number.trim() || '-',
      grade: grade || 'ป.5',
      isSample: false,
      scores: {},
      completedMissions: [],
      lastActive: 'กำลังใช้งาน',
    };
    setState((prev) => ({
      ...prev,
      currentStudentId: newId,
      students: [newStu, ...prev.students],
    }));
  };

  const switchStudentById = (id) => {
    setState((prev) =>
      prev.students.some((s) => s.id === id) ? { ...prev, currentStudentId: id } : prev
    );
  };

  const completeMission = useCallback((missionId) => {
    setState((prev) => {
      const stu = prev.students.find((s) => s.id === prev.currentStudentId);
      if (!stu || stu.completedMissions.includes(missionId)) return prev;
      return {
        ...prev,
        students: prev.students.map((s) =>
          s.id === prev.currentStudentId
            ? {
                ...s,
                completedMissions: [...s.completedMissions, missionId],
                lastActive: 'กำลังใช้งาน',
              }
            : s
        ),
      };
    });
  }, []);

  const saveQuizResult = (labId, mode, score, total, answers) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => {
        if (s.id !== prev.currentStudentId) return s;
        const prevLabScore = s.scores[labId] || {};
        return {
          ...s,
          lastActive: 'กำลังใช้งาน',
          scores: {
            ...s.scores,
            [labId]: {
              ...prevLabScore,
              [mode]: score,
              total,
              [`${mode}Total`]: total,
              [`${mode}Answers`]: answers,
            },
          },
        };
      }),
    }));
  };

  // Teacher actions: manage quizzes
  const addQuizQuestion = (labId, questionObj) => {
    const newQ = {
      ...questionObj,
      id: `q-custom-${Date.now()}`,
    };
    setState((prev) => ({
      ...prev,
      quizzes: {
        ...prev.quizzes,
        [labId]: [...(prev.quizzes[labId] || []), newQ],
      },
    }));
  };

  const updateQuizQuestion = (labId, questionId, updatedObj) => {
    setState((prev) => ({
      ...prev,
      quizzes: {
        ...prev.quizzes,
        [labId]: (prev.quizzes[labId] || []).map((q) =>
          q.id === questionId ? { ...q, ...updatedObj } : q
        ),
      },
    }));
  };

  const deleteQuizQuestion = (labId, questionId) => {
    setState((prev) => ({
      ...prev,
      quizzes: {
        ...prev.quizzes,
        [labId]: (prev.quizzes[labId] || []).filter((q) => q.id !== questionId),
      },
    }));
  };

  const resetQuizzesToDefault = () => {
    setState((prev) => ({
      ...prev,
      quizzes: DEFAULT_QUIZZES,
    }));
  };

  // Teacher actions: custom lab challenges
  const addCustomChallenge = (labId, challenge) => {
    setState((prev) => ({
      ...prev,
      customChallenges: {
        ...prev.customChallenges,
        [labId]: [
          ...(prev.customChallenges[labId] || []),
          { ...challenge, id: `tc-${Date.now()}` },
        ],
      },
    }));
  };

  const deleteCustomChallenge = (labId, challengeId) => {
    setState((prev) => ({
      ...prev,
      customChallenges: {
        ...prev.customChallenges,
        [labId]: (prev.customChallenges[labId] || []).filter((c) => c.id !== challengeId),
      },
    }));
  };

  return (
    <LabContext.Provider
      value={{
        currentStudent,
        students: state.students,
        quizzes: state.quizzes,
        customChallenges: state.customChallenges,
        muted: state.muted,
        triggerSound,
        toggleMute,
        updateCurrentStudentProfile,
        addOrSwitchStudent,
        switchStudentById,
        completeMission,
        saveQuizResult,
        addQuizQuestion,
        updateQuizQuestion,
        deleteQuizQuestion,
        resetQuizzesToDefault,
        addCustomChallenge,
        deleteCustomChallenge,
      }}
    >
      {children}
    </LabContext.Provider>
  );
}

export function useLab() {
  const ctx = useContext(LabContext);
  if (!ctx) throw new Error('useLab must be used inside LabProvider');
  return ctx;
}
