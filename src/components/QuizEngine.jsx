import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  FlaskConical,
  Award,
  Lightbulb,
  TrendingUp,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useLab } from '../context/LabContext';

const CHOICE_LABELS = ['ก', 'ข', 'ค', 'ง'];

export default function QuizEngine({ lab, mode, onGoToLab, onGoToPostTest }) {
  // mode: 'pre' | 'post'
  const { quizzes, currentStudent, saveQuizResult, triggerSound } = useLab();
  const questions = quizzes[lab.id] || [];

  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [showPreReview, setShowPreReview] = useState(false);

  const isPre = mode === 'pre';
  const prevScore = currentStudent.scores?.[lab.id] || {};

  if (questions.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
        <p className="text-slate-600 font-bold">ยังไม่มีข้อสอบในบทเรียนนี้</p>
        <p className="text-xs text-slate-500 mt-1">
          คุณครูสามารถเพิ่มข้อสอบได้ในหน้า "โหมดครูผู้สอน" ครับ
        </p>
      </div>
    );
  }

  const safeIdx = Math.min(currentIdx, questions.length - 1);
  const currentQ = questions[safeIdx];
  const chosenOption = selectedAnswers[currentQ.id];

  const handleSelectOption = (optIdx) => {
    triggerSound('click');
    setSelectedAnswers((prev) => ({
      ...prev,
      [currentQ.id]: optIdx,
    }));
  };

  const handleNextOrFinish = () => {
    if (safeIdx < questions.length - 1) {
      triggerSound('click');
      setCurrentIdx(safeIdx + 1);
    } else {
      const correctCount = questions.reduce(
        (sum, q) => sum + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0),
        0
      );
      saveQuizResult(lab.id, mode, correctCount, questions.length, selectedAnswers);
      triggerSound('success');
      setSubmitted(true);
    }
  };

  const handleRetake = () => {
    triggerSound('click');
    setCurrentIdx(0);
    setSelectedAnswers({});
    setSubmitted(false);
    setShowPreReview(false);
  };

  // === RESULTS & DETAILED EXPLANATION VIEW ===
  if (submitted) {
    const score = questions.reduce(
      (sum, q) => sum + (selectedAnswers[q.id] === q.correctIndex ? 1 : 0),
      0
    );
    const pct = Math.min(100, Math.round((score / questions.length) * 100));
    const preScoreVal = prevScore.pre;
    const preTotal = prevScore.preTotal ?? prevScore.total ?? questions.length;
    const prePct =
      preScoreVal !== undefined && preTotal > 0
        ? Math.min(100, Math.round((preScoreVal / preTotal) * 100))
        : 0;
    const hasSameDenominator = preTotal === questions.length;
    const gain = !isPre && preScoreVal !== undefined ? score - preScoreVal : null;
    const gainPct = !isPre && preScoreVal !== undefined ? pct - prePct : null;
    const isImproved = hasSameDenominator ? gain > 0 : gainPct > 0;
    const isSame = hasSameDenominator ? gain === 0 : gainPct === 0;

    return (
      <div className="space-y-6">
        {/* Summary Card */}
        <div className="bg-white rounded-3xl border-2 border-sky-200 shadow-lab overflow-hidden">
          <div
            className={`p-6 sm:p-7 text-white bg-gradient-to-r ${
              pct >= 80
                ? 'from-emerald-500 to-teal-600'
                : pct >= 60
                ? 'from-sky-500 to-indigo-600'
                : 'from-amber-500 to-orange-600'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wide text-white/85">
                  {isPre ? 'ผลแบบทดสอบก่อนเรียน (Pre-Test)' : 'ผลแบบทดสอบหลังเรียน (Post-Test)'} •{' '}
                  {lab.title}
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">
                  ได้คะแนน {score} / {questions.length} คะแนน ({pct}%)
                </h2>
                <p className="text-sm text-white/90 font-body mt-1">
                  {isPre
                    ? 'เยี่ยมมากที่ลองทำก่อนเรียน! ต่อไปไปลงมือทดลองในห้องแล็บจริงกันเลย แล้วกลับมาทดสอบหลังเรียนดูว่าจะทำได้เพิ่มขึ้นแค่ไหน!'
                    : pct >= 80
                    ? 'เก่งมาก! คุณเข้าใจหลักการฟิสิกส์จากการทดลองได้อย่างยอดเยี่ยม!'
                    : 'ทำได้ดีมากครับ ลองอ่านเฉลยอธิบายเหตุผลด้านล่าง แล้วกลับไปทดลองซ้ำในจุดที่สงสัยได้เลย!'}
                </p>
              </div>
              <div className="w-20 h-20 rounded-3xl bg-white/20 backdrop-blur-sm border border-white/30 flex flex-col items-center justify-center">
                <Award className="w-9 h-9 text-amber-200" />
                <span className="text-xs font-extrabold mt-0.5">{pct}%</span>
              </div>
            </div>
          </div>

          {/* Pre vs Post Comparison Bar (shown after Post-Test) */}
          {!isPre && preScoreVal !== undefined && (
            <div className="p-5 bg-emerald-50/70 border-b border-emerald-100">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="font-bold text-emerald-900 text-sm flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  เปรียบเทียบพัฒนาการ (ก่อนเรียน vs หลังเรียน)
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                    isImproved
                      ? 'bg-emerald-600 text-white'
                      : isSame
                      ? 'bg-sky-600 text-white'
                      : 'bg-amber-500 text-white'
                  }`}
                >
                  {isImproved
                    ? hasSameDenominator
                      ? `เพิ่มขึ้น +${gain} คะแนน! 🎉`
                      : `เพิ่มขึ้น +${gainPct}%! 🎉`
                    : isSame
                    ? 'รักษาระดับคะแนนได้ดี!'
                    : 'ลองทบทวนเฉลยและทดลองอีกครั้งนะ!'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                    <span>ก่อนเรียน (Pre-Test)</span>
                    <span>
                      {preScoreVal}/{preTotal}
                    </span>
                  </div>
                  <div className="h-3 bg-white rounded-full overflow-hidden border border-slate-200">
                    <div
                      className="h-full bg-slate-400 rounded-full"
                      style={{ width: `${prePct}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-bold text-emerald-800 mb-1">
                    <span>หลังเรียน (Post-Test)</span>
                    <span>
                      {score}/{questions.length}
                    </span>
                  </div>
                  <div className="h-3 bg-white rounded-full overflow-hidden border border-emerald-200">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="p-4 sm:p-5 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={handleRetake}
              className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-sm font-bold flex items-center gap-2 transition"
            >
              <RotateCcw className="w-4 h-4" />
              ทำแบบทดสอบอีกครั้ง
            </button>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  triggerSound('click');
                  onGoToLab();
                }}
                className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold flex items-center gap-2 shadow-md shadow-sky-600/20 transition"
              >
                <FlaskConical className="w-4 h-4" />
                {isPre ? 'ไปลงมือทดลองในห้องแล็บเลย!' : 'กลับไปทดลองเพิ่มเติม'}
              </button>
              {isPre && (
                <button
                  onClick={() => {
                    triggerSound('click');
                    onGoToPostTest();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-sm font-bold"
                >
                  ไปแบบทดสอบหลังเรียน
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Pre-Test Spoiler Guard Banner */}
        {isPre && (
          <div className="bg-amber-50/90 rounded-2xl border border-amber-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="font-extrabold text-amber-950 text-sm sm:text-base flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
                เก็บเฉลยไว้ดูหลังทดลองเสร็จ!
              </div>
              <p className="text-xs sm:text-sm text-amber-900/90 font-body leading-relaxed">
                เราจะยังไม่เฉลยคำตอบตอนนี้ เพื่อให้นักเรียนได้ไปค้นหาคำตอบจากการทดลองจริงในห้องแล็บก่อน
                แล้วค่อยดูเฉลยพร้อมเหตุผลครบทุกข้อในแบบทดสอบหลังเรียนครับ
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerSound('click');
                setShowPreReview((v) => !v);
              }}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-100/70 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-1.5 transition shrink-0"
            >
              {showPreReview ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" /> ซ่อนเฉลยก่อนเรียน
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" /> ดูเฉลยก่อนเรียน (สำหรับครู/ทบทวน)
                </>
              )}
            </button>
          </div>
        )}

        {/* Detailed Answer Review with Explanations (Auto on Post-Test, opt-in on Pre-Test) */}
        {(!isPre || showPreReview) && (
          <div className="space-y-4">
            <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-500" />
              เฉลยคำตอบพร้อมคำอธิบายเหตุผลทางวิทยาศาสตร์
            </h3>

            {questions.map((q, idx) => {
              const userChoice = selectedAnswers[q.id];
              const isCorrect = userChoice === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className={`bg-white rounded-2xl border-2 p-5 shadow-card ${
                    isCorrect ? 'border-emerald-200' : 'border-rose-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="font-bold text-slate-900 text-sm sm:text-base leading-snug">
                      <span className="text-slate-400 mr-1.5">ข้อ {idx + 1}.</span>
                      {q.question}
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-extrabold shrink-0 flex items-center gap-1 ${
                        isCorrect
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> ตอบถูก
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> ตอบผิด
                        </>
                      )}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 text-xs sm:text-sm">
                    {q.options.map((opt, oIdx) => {
                      const isRightOpt = oIdx === q.correctIndex;
                      const isUserOpt = oIdx === userChoice;
                      return (
                        <div
                          key={oIdx}
                          className={`px-3.5 py-2.5 rounded-xl border font-body flex items-start gap-2 ${
                            isRightOpt
                              ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold'
                              : isUserOpt
                              ? 'bg-rose-50 border-rose-300 text-rose-900'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          <span className="font-bold shrink-0">{CHOICE_LABELS[oIdx]}.</span>
                          <span>{opt}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation Callout */}
                  <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs sm:text-sm text-amber-950 font-body leading-relaxed">
                    <strong className="text-amber-800">💡 เหตุผลทางวิทยาศาสตร์: </strong>
                    {q.explanation}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // === ACTIVE QUESTION TAKING VIEW ===
  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-lab overflow-hidden max-w-3xl mx-auto">
      {/* Header */}
      <div className="p-5 sm:p-6 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`px-3 py-1 rounded-full text-xs font-extrabold ${
              isPre ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {isPre ? 'แบบทดสอบก่อนเรียน (Pre-Test)' : 'แบบทดสอบหลังเรียน (Post-Test)'}
          </span>
          <span className="text-xs font-bold text-slate-500">
            ข้อที่ {safeIdx + 1} จาก {questions.length} ข้อ • ระดับ {currentQ.grade}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-sky-600 rounded-full transition-all duration-300"
            style={{ width: `${Math.round(((safeIdx + 1) / questions.length) * 100)}%` }}
          />
        </div>
      </div>

      {/* Question Body */}
      <div className="p-6 sm:p-8 space-y-5">
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-relaxed">
          {safeIdx + 1}. {currentQ.question}
        </h2>

        <div className="space-y-3" role="group" aria-label="ตัวเลือกคำตอบ">
          {currentQ.options.map((opt, idx) => {
            const isSelected = chosenOption === idx;
            return (
              <button
                key={idx}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelectOption(idx)}
                className={`w-full p-4 rounded-2xl border-2 text-left transition flex items-start gap-3.5 ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-sky-300 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`w-8 h-8 rounded-xl font-extrabold text-sm flex items-center justify-center shrink-0 transition ${
                    isSelected
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {CHOICE_LABELS[idx]}
                </span>
                <span className="text-sm sm:text-base font-body text-slate-800 pt-0.5 leading-relaxed">
                  {opt}
                </span>
              </button>
            );
          })}
        </div>

        {/* Footer Nav */}
        <div className="pt-4 flex items-center justify-between gap-3 border-t border-slate-100">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => {
              triggerSound('click');
              setCurrentIdx((i) => Math.max(0, Math.min(i, questions.length - 1) - 1));
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 text-sm font-bold transition"
          >
            ← ข้อก่อนหน้า
          </button>

          <button
            type="button"
            disabled={chosenOption === undefined}
            onClick={handleNextOrFinish}
            className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white text-sm font-bold flex items-center gap-2 shadow-md shadow-sky-600/20 transition"
          >
            {safeIdx < questions.length - 1 ? (
              <>
                ข้อถัดไป <ArrowRight className="w-4 h-4" />
              </>
            ) : (
              <>
                {isPre ? 'ส่งคำตอบก่อนเรียน' : 'ส่งคำตอบและดูเฉลย'}{' '}
                <CheckCircle2 className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
