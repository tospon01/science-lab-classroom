import React, { useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  Save,
  X,
  Megaphone,
  CheckCircle2,
} from 'lucide-react';
import { LABS, GRADES } from '../../data/curriculum';
import { useLab } from '../../context/LabContext';

const CHOICE_LABELS = ['ก', 'ข', 'ค', 'ง'];

const EMPTY_FORM = {
  grade: 'ป.5',
  question: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  explanation: '',
};

export default function QuizManagerTab() {
  const {
    quizzes,
    customChallenges,
    addQuizQuestion,
    updateQuizQuestion,
    deleteQuizQuestion,
    resetQuizzesToDefault,
    addCustomChallenge,
    deleteCustomChallenge,
    triggerSound,
  } = useLab();

  const [selectedLabId, setSelectedLabId] = useState('circuits');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const formRef = useRef(null);

  // Custom Challenge state
  const [challengeTitle, setChallengeTitle] = useState('');
  const [challengeDesc, setChallengeDesc] = useState('');

  const labQuestions = quizzes[selectedLabId] || [];
  const labChallenges = customChallenges[selectedLabId] || [];

  const resetFormState = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
  };

  const scrollFormIntoView = () => {
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const openAddForm = () => {
    triggerSound('click');
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
    scrollFormIntoView();
  };

  const openEditForm = (q) => {
    triggerSound('click');
    setEditingId(q.id);
    setForm({
      grade: q.grade || 'ป.5',
      question: q.question,
      options: [...q.options],
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    });
    setFormError('');
    setFormOpen(true);
    scrollFormIntoView();
  };

  const handleSaveQuestion = (e) => {
    e.preventDefault();
    const trimmedQuestion = form.question.trim();
    const trimmedOptions = form.options.map((o) => o.trim());
    const trimmedExplanation = form.explanation.trim();

    if (!trimmedQuestion) {
      setFormError('กรุณากรอกคำถาม / โจทย์ให้ครบถ้วน');
      triggerSound('error');
      return;
    }
    if (trimmedOptions.some((o) => !o)) {
      setFormError('กรุณากรอกตัวเลือกให้ครบทั้ง 4 ข้อ (ห้ามเว้นว่าง)');
      triggerSound('error');
      return;
    }
    if (!trimmedExplanation) {
      setFormError('กรุณากรอกคำอธิบายเฉลยเหตุผลให้ครบถ้วน');
      triggerSound('error');
      return;
    }

    const payload = {
      grade: form.grade || 'ป.5',
      question: trimmedQuestion,
      options: trimmedOptions,
      correctIndex: form.correctIndex,
      explanation: trimmedExplanation,
    };

    triggerSound('success');
    if (editingId) {
      updateQuizQuestion(selectedLabId, editingId, payload);
    } else {
      addQuizQuestion(selectedLabId, payload);
    }
    resetFormState();
  };

  const handleDeleteQuestion = (q, idx) => {
    if (!window.confirm(`ต้องการลบข้อสอบข้อที่ ${idx + 1} ออกจากคลังหรือไม่?`)) return;
    triggerSound('click');
    deleteQuizQuestion(selectedLabId, q.id);
    if (editingId === q.id) {
      resetFormState();
    }
  };

  const handleAddChallenge = (e) => {
    e.preventDefault();
    if (!challengeTitle.trim() || !challengeDesc.trim()) return;
    triggerSound('success');
    addCustomChallenge(selectedLabId, {
      title: challengeTitle.trim(),
      desc: challengeDesc.trim(),
      createdBy: 'คุณครูผู้สอน',
    });
    setChallengeTitle('');
    setChallengeDesc('');
  };

  return (
    <div className="space-y-6">
      {/* Lab Filter + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
        <div className="flex flex-wrap gap-2">
          {LABS.map((lab) => (
            <button
              key={lab.id}
              onClick={() => {
                triggerSound('click');
                setSelectedLabId(lab.id);
                resetFormState();
              }}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                selectedLabId === lab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
              }`}
            >
              {lab.title} ({(quizzes[lab.id] || []).length} ข้อ)
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (window.confirm('ต้องการรีเซ็ตข้อสอบทุกบทกลับเป็นค่าเริ่มต้น สสวท. หรือไม่?')) {
                resetQuizzesToDefault();
                resetFormState();
                triggerSound('click');
              }
            }}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> รีเซ็ตคลังมาตรฐาน
          </button>
          <button
            onClick={openAddForm}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> เพิ่มข้อสอบใหม่
          </button>
        </div>
      </div>

      {/* Add / Edit Question Form */}
      {formOpen && (
        <form
          ref={formRef}
          onSubmit={handleSaveQuestion}
          className="bg-indigo-50/70 rounded-3xl border-2 border-indigo-200 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-indigo-950 text-base">
              {editingId ? 'แก้ไขข้อสอบ' : 'สร้างข้อสอบใหม่สำหรับบทเรียนนี้'}
            </h3>
            <button
              type="button"
              aria-label="ปิดแบบฟอร์มข้อสอบ"
              onClick={resetFormState}
              className="w-8 h-8 rounded-full bg-white text-slate-500 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-bold text-slate-700 mb-1">คำถาม / โจทย์</label>
              <input
                type="text"
                required
                value={form.question}
                onChange={(e) => {
                  setForm({ ...form, question: e.target.value });
                  if (formError) setFormError('');
                }}
                placeholder="พิมพ์โจทย์คำถามวิทยาศาสตร์..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ระดับชั้น</label>
              <select
                value={form.grade}
                onChange={(e) => setForm({ ...form, grade: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700">
              ตัวเลือก (คลิกเลือกปุ่มวงกลมหน้าข้อที่ถูกต้อง):
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {form.options.map((opt, idx) => (
                <div
                  key={idx}
                  className={`flex items-center gap-2 p-2 rounded-xl border bg-white ${
                    form.correctIndex === idx ? 'border-emerald-500 ring-1 ring-emerald-400' : 'border-slate-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="correctIndex"
                    checked={form.correctIndex === idx}
                    onChange={() => setForm({ ...form, correctIndex: idx })}
                    className="w-4 h-4 accent-emerald-600 ml-1"
                  />
                  <span className="text-xs font-extrabold text-slate-600">{CHOICE_LABELS[idx]}.</span>
                  <input
                    type="text"
                    required
                    value={opt}
                    onChange={(e) => {
                      const next = [...form.options];
                      next[idx] = e.target.value;
                      setForm({ ...form, options: next });
                      if (formError) setFormError('');
                    }}
                    placeholder={`ตัวเลือก ${CHOICE_LABELS[idx]}`}
                    className="flex-1 text-sm outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              คำอธิบายเฉลยเหตุผล (จะแสดงให้นักเรียนอ่านหลังส่งคำตอบ)
            </label>
            <textarea
              rows={2}
              required
              value={form.explanation}
              onChange={(e) => {
                setForm({ ...form, explanation: e.target.value });
                if (formError) setFormError('');
              }}
              placeholder="อธิบายเหตุผลทางวิทยาศาสตร์อย่างเข้าใจง่ายสำหรับเด็กประถม..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-body"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetFormState}
              className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-sm font-bold"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> บันทึกข้อสอบ
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Question List + Custom Teacher Lab Challenges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Quiz Question Cards */}
        <div className="lg:col-span-8 space-y-3">
          {labQuestions.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <div className="text-slate-700 font-extrabold text-base">
                ยังไม่มีข้อสอบในบทเรียนนี้
              </div>
              <p className="text-xs sm:text-sm text-slate-500 font-body">
                คุณครูสามารถเพิ่มข้อสอบใหม่เอง หรือกดปุ่ม &quot;รีเซ็ตคลังมาตรฐาน&quot; เพื่อนำข้อสอบ สสวท. กลับมาได้ครับ
              </p>
              <button
                type="button"
                onClick={openAddForm}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <Plus className="w-4 h-4" /> เพิ่มข้อสอบข้อแรก
              </button>
            </div>
          ) : (
            labQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-card space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 mr-2">
                      ข้อ {idx + 1} • {q.grade}
                    </span>
                    <span className="font-bold text-slate-900 text-sm sm:text-base">
                      {q.question}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(q)}
                      className="p-2 rounded-lg bg-slate-100 hover:bg-sky-100 text-slate-600 hover:text-sky-700 transition"
                      title="แก้ไข"
                      aria-label={`แก้ไขข้อสอบข้อที่ ${idx + 1}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(q, idx)}
                      className="p-2 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-600 transition"
                      title="ลบข้อสอบ"
                      aria-label={`ลบข้อสอบข้อที่ ${idx + 1}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs font-body">
                  {q.options.map((opt, oIdx) => (
                    <div
                      key={oIdx}
                      className={`px-3 py-2 rounded-xl border flex items-center gap-1.5 ${
                        oIdx === q.correctIndex
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                          : 'bg-slate-50 border-slate-100 text-slate-600'
                      }`}
                    >
                      {oIdx === q.correctIndex && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      )}
                      <span>
                        <strong>{CHOICE_LABELS[oIdx]}.</strong> {opt}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="text-xs text-amber-900 bg-amber-50/70 px-3 py-2 rounded-xl border border-amber-100 font-body">
                  <strong>เฉลยเหตุผล:</strong> {q.explanation}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Custom Teacher Lab Challenges */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-5 shadow-card space-y-4">
          <div>
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-indigo-600" />
              สร้างโจทย์ภารกิจพิเศษในแล็บ
            </h3>
            <p className="text-xs text-slate-500 font-body mt-0.5">
              โจทย์ที่สร้างจะไปปรากฏที่แถบ "โจทย์พิเศษจากคุณครู" ในห้องทดลองของนักเรียนทันที
            </p>
          </div>

          <form onSubmit={handleAddChallenge} className="space-y-2.5">
            <input
              type="text"
              required
              value={challengeTitle}
              onChange={(e) => setChallengeTitle(e.target.value)}
              placeholder="หัวข้อโจทย์ เช่น ภารกิจลดแรงเสียดทาน"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
            />
            <textarea
              rows={3}
              required
              value={challengeDesc}
              onChange={(e) => setChallengeDesc(e.target.value)}
              placeholder="รายละเอียดคำสั่งให้นักเรียนลงมือทดลอง..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-body"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> มอบหมายโจทย์นี้ให้นักเรียน
            </button>
          </form>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-500">
              โจทย์พิเศษที่เปิดใช้งานอยู่ ({labChallenges.length}):
            </div>
            {labChallenges.length === 0 ? (
              <div className="text-xs text-slate-400 text-center py-4">
                ยังไม่มีโจทย์พิเศษในบทเรียนนี้
              </div>
            ) : (
              labChallenges.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-indigo-950">{c.title}</div>
                    <p className="text-[11px] text-slate-600 font-body mt-0.5">{c.desc}</p>
                  </div>
                  <button
                    onClick={() => deleteCustomChallenge(selectedLabId, c.id)}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    title="ลบโจทย์"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
