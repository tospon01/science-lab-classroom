import React, { useState } from 'react';
import { Printer, FileText, Plus, Trash2, CheckSquare } from 'lucide-react';
import { LABS, GRADES } from '../../data/curriculum';
import { useLab } from '../../context/LabContext';

const CHOICE_LABELS = ['ก', 'ข', 'ค', 'ง'];

export default function WorksheetBuilderTab() {
  const { quizzes, triggerSound } = useLab();

  const [labId, setLabId] = useState('circuits');
  const [schoolName, setSchoolName] = useState('โรงเรียนประถมศึกษาวิทย์คิดสนุก');
  const [teacherName, setTeacherName] = useState('คุณครูวิทยาศาสตร์');
  const [targetGrade, setTargetGrade] = useState('ป.6');
  const [includeObjectives, setIncludeObjectives] = useState(true);
  const [includeHypothesis, setIncludeHypothesis] = useState(true);
  const [includeTable, setIncludeTable] = useState(true);
  const [includeReflections, setIncludeReflections] = useState(true);
  const [includeMiniQuiz, setIncludeMiniQuiz] = useState(true);
  const [showTeacherKey, setShowTeacherKey] = useState(false);

  const [extraQuestionInput, setExtraQuestionInput] = useState('');
  const [extraQuestionsByLab, setExtraQuestionsByLab] = useState({
    circuits: [],
    forces: [],
    optics: [],
    magnets: [],
    sound: [],
  });

  const lab = LABS.find((l) => l.id === labId) || LABS[0];
  const tpl = lab.worksheetTemplate;
  const miniQuizItems = (quizzes[lab.id] || []).slice(0, 3);
  const extraQs = extraQuestionsByLab[lab.id] || [];

  let sectionCounter = 0;
  const hypothesisSec = includeHypothesis ? ++sectionCounter : null;
  const tableSec = includeTable ? ++sectionCounter : null;
  const reflectionSec = includeReflections ? ++sectionCounter : null;
  const miniQuizSec = includeMiniQuiz && miniQuizItems.length > 0 ? ++sectionCounter : null;
  const hasAnswerKeyContent =
    includeReflections || (includeMiniQuiz && miniQuizItems.length > 0);

  const handleAddExtraQuestion = (e) => {
    e.preventDefault();
    if (!extraQuestionInput.trim()) return;
    triggerSound('click');
    setExtraQuestionsByLab((prev) => ({
      ...prev,
      [lab.id]: [...(prev[lab.id] || []), extraQuestionInput.trim()],
    }));
    setExtraQuestionInput('');
  };

  const handleRemoveExtraQuestion = (idx) => {
    setExtraQuestionsByLab((prev) => ({
      ...prev,
      [lab.id]: (prev[lab.id] || []).filter((_, i) => i !== idx),
    }));
  };

  const handlePrint = () => {
    triggerSound('success');
    window.print();
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start print:block">
      {/* Left Configuration Controls (Hidden on Print) */}
      <div className="no-print xl:col-span-4 bg-white rounded-3xl border border-slate-200 p-5 shadow-card space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-600" />
          <h3 className="font-extrabold text-slate-900 text-base">ตั้งค่าใบงานการทดลอง A4</h3>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">เลือกบทเรียน / แล็บ</label>
            <select
              value={labId}
              onChange={(e) => {
                setLabId(e.target.value);
                const found = LABS.find((l) => l.id === e.target.value);
                if (found) setTargetGrade(found.recommendedGrades[found.recommendedGrades.length - 1]);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {LABS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} ({l.gradeRange})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">ชื่อโรงเรียน</label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ชื่อครูผู้สอน</label>
              <input
                type="text"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">ระดับชั้น</label>
              <select
                value={targetGrade}
                onChange={(e) => setTargetGrade(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    ชั้น {g}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section Toggles */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
            องค์ประกอบในใบงาน:
          </div>
          {[
            { label: 'จุดประสงค์และตัวชี้วัด สสวท.', val: includeObjectives, set: setIncludeObjectives },
            { label: 'คำถามตั้งสมมติฐานก่อนทดลอง', val: includeHypothesis, set: setIncludeHypothesis },
            { label: 'ตารางบันทึกผลการทดลอง', val: includeTable, set: setIncludeTable },
            { label: 'คำถามชวนคิดหลังการทดลอง', val: includeReflections, set: setIncludeReflections },
            { label: 'แบบทดสอบสั้นท้ายใบงาน (3 ข้อ)', val: includeMiniQuiz, set: setIncludeMiniQuiz },
            { label: 'แสดงแนวเฉลยสำหรับครู (Teacher Key)', val: showTeacherKey, set: setShowTeacherKey },
          ].map((item, idx) => (
            <label
              key={idx}
              className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer py-1"
            >
              <input
                type="checkbox"
                checked={item.val}
                onChange={(e) => item.set(e.target.checked)}
                className="w-4 h-4 accent-indigo-600 rounded"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>

        {/* Add Custom Reflection Question */}
        <form onSubmit={handleAddExtraQuestion} className="pt-3 border-t border-slate-100 space-y-2">
          <label className="block text-xs font-bold text-slate-700">
            เพิ่มคำถามท้ายใบงานของคุณครูเอง:
          </label>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={extraQuestionInput}
              onChange={(e) => setExtraQuestionInput(e.target.value)}
              placeholder="พิมพ์คำถามเพิ่มเติม..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> เพิ่ม
            </button>
          </div>
          {extraQs.length > 0 && (
            <div className="space-y-1">
              {extraQs.map((q, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-2 text-[11px] bg-slate-50 px-2.5 py-1.5 rounded-lg"
                >
                  <span className="truncate">{q}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveExtraQuestion(i)}
                    className="text-rose-500 hover:text-rose-700 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>

        <button
          onClick={handlePrint}
          className="w-full py-3 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-indigo-600/25 transition"
        >
          <Printer className="w-4 h-4" />
          พิมพ์ใบงาน / บันทึกเป็น PDF (A4)
        </button>
      </div>

      {/* Right Live Printable A4 Worksheet Preview */}
      <div className="xl:col-span-8 print:w-full">
        <div className="print-only-sheet bg-white rounded-3xl border border-slate-300 shadow-lab p-6 sm:p-10 font-body text-slate-900 space-y-5">
          {/* Worksheet Header */}
          <div className="border-b-2 border-slate-800 pb-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-slate-600">{schoolName}</div>
                <h2 className="text-xl font-extrabold text-slate-900 mt-0.5 font-sans">
                  ใบงานการทดลองวิทยาศาสตร์ เรื่อง {lab.title}
                </h2>
                <div className="text-xs text-slate-600 mt-1">
                  กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี • ระดับชั้น {targetGrade} • ครูผู้สอน: {teacherName}
                </div>
              </div>
              <div className="border-2 border-slate-800 rounded-xl px-3 py-2 text-center shrink-0">
                <div className="text-[10px] font-bold">คะแนนที่ได้</div>
                <div className="text-lg font-extrabold mt-0.5">____ / 10</div>
              </div>
            </div>

            {/* Student Name Line */}
            <div className="mt-4 grid grid-cols-12 gap-3 text-xs sm:text-sm pt-3 border-t border-dashed border-slate-300">
              <div className="col-span-6 flex items-baseline gap-1.5">
                <span className="shrink-0">ชื่อ-สกุล</span>
                <span className="flex-1 border-b border-dotted border-slate-500 h-4" />
              </div>
              <div className="col-span-3 flex items-baseline gap-1.5">
                <span className="shrink-0">ชั้น {targetGrade} /</span>
                <span className="flex-1 border-b border-dotted border-slate-500 h-4" />
              </div>
              <div className="col-span-3 flex items-baseline gap-1.5">
                <span className="shrink-0">เลขที่</span>
                <span className="flex-1 border-b border-dotted border-slate-500 h-4" />
              </div>
            </div>
          </div>

          {/* Learning Objectives */}
          {includeObjectives && (
            <div className="print-break-inside-avoid bg-slate-50 border border-slate-300 rounded-xl p-3.5 text-xs sm:text-sm">
              <div className="font-bold text-slate-900 font-sans">
                มาตรฐาน/ตัวชี้วัด ({lab.standardCode}):
              </div>
              <p className="text-slate-700 mt-0.5">{lab.standardDesc}</p>
            </div>
          )}

          {/* Hypothesis Box */}
          {includeHypothesis && (
            <div className="print-break-inside-avoid space-y-2">
              <div className="font-bold text-sm font-sans">
                ตอนที่ {hypothesisSec}: ตั้งสมมติฐานก่อนการทดลอง
              </div>
              <p className="text-xs sm:text-sm text-slate-700">{tpl.hypothesisPrompt}</p>
              <div className="border border-slate-400 rounded-xl p-3 space-y-4">
                <div className="border-b border-dotted border-slate-400 h-4" />
                <div className="border-b border-dotted border-slate-400 h-4" />
              </div>
            </div>
          )}

          {/* Observation Table */}
          {includeTable && (
            <div className="print-break-inside-avoid space-y-2">
              <div className="font-bold text-sm font-sans">
                ตอนที่ {tableSec}: ตารางบันทึกผลการทดลอง (จากการทดลองในห้องแล็บเสมือนจริง)
              </div>
              <table className="w-full border-collapse border border-slate-800 text-xs">
                <thead>
                  <tr className="bg-slate-100">
                    {tpl.tableHeaders.map((h, i) => (
                      <th key={i} className="border border-slate-800 py-2 px-2 text-left font-bold font-sans">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tpl.tableRows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="border border-slate-800 py-2.5 px-2">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Reflection Questions */}
          {includeReflections && (
            <div className="space-y-3">
              <div className="font-bold text-sm font-sans">
                ตอนที่ {reflectionSec}: คำถามชวนคิดและสรุปผลการทดลอง
              </div>
              {[...tpl.reflectionQuestions, ...extraQs].map((q, idx) => (
                <div key={idx} className="print-break-inside-avoid space-y-2">
                  <div className="text-xs sm:text-sm font-semibold">
                    {idx + 1}. {q}
                  </div>
                  <div className="border-b border-dotted border-slate-400 h-5" />
                  <div className="border-b border-dotted border-slate-400 h-5" />
                </div>
              ))}
            </div>
          )}

          {/* Mini Quiz */}
          {includeMiniQuiz && miniQuizItems.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-300">
              <div className="font-bold text-sm font-sans">
                ตอนที่ {miniQuizSec}: แบบทดสอบตรวจสอบความเข้าใจ (วงกลมคำตอบที่ถูกต้องที่สุด)
              </div>
              {miniQuizItems.map((q, idx) => (
                <div key={q.id} className="print-break-inside-avoid text-xs sm:text-sm space-y-1">
                  <div className="font-semibold">
                    {idx + 1}. {q.question}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-0.5 pl-4 text-slate-700">
                    {q.options.map((opt, oIdx) => (
                      <div key={oIdx}>
                        {CHOICE_LABELS[oIdx]}. {opt}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Optional Teacher Answer Key */}
          {showTeacherKey && hasAnswerKeyContent && (
            <div className="print-break-inside-avoid mt-4 p-4 rounded-xl border-2 border-dashed border-indigo-400 bg-indigo-50/50 space-y-2 text-xs">
              <div className="font-extrabold text-indigo-900 font-sans">
                🔑 แนวคำตอบเฉลยสำหรับครูผู้สอน (Teacher Answer Key)
              </div>
              {includeReflections && (
                <div className="space-y-1 text-slate-800">
                  <div className="font-bold">แนวคำตอบตอนที่ {reflectionSec}:</div>
                  {tpl.teacherAnswerKey.map((ans, i) => (
                    <div key={i}>
                      {i + 1}. {ans}
                    </div>
                  ))}
                  {extraQs.length > 0 && (
                    <div className="text-indigo-800 italic pt-0.5">
                      หมายเหตุ: ข้อที่{' '}
                      {extraQs.length === 1
                        ? tpl.teacherAnswerKey.length + 1
                        : `${tpl.teacherAnswerKey.length + 1}–${
                            tpl.teacherAnswerKey.length + extraQs.length
                          }`}{' '}
                      เป็นคำถามเพิ่มเติมจากคุณครู (พิจารณาคำตอบตามดุลยพินิจของผู้สอน)
                    </div>
                  )}
                </div>
              )}
              {includeMiniQuiz && miniQuizItems.length > 0 && (
                <div className="pt-1 text-slate-800">
                  <strong>เฉลยตอนที่ {miniQuizSec}:</strong>{' '}
                  {miniQuizItems
                    .map((q, i) => `ข้อ ${i + 1} ตอบ ${CHOICE_LABELS[q.correctIndex]}`)
                    .join('  |  ')}
                </div>
              )}
            </div>
          )}

          {showTeacherKey && !hasAnswerKeyContent && (
            <div className="no-print mt-4 p-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-500 text-center">
              กรุณาเลือกเปิด &quot;คำถามชวนคิดหลังการทดลอง&quot; หรือ &quot;แบบทดสอบสั้นท้ายใบงาน&quot; เพื่อแสดงแนวเฉลยสำหรับครู
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
