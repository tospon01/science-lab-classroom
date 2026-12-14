import React, { useMemo } from 'react';
import {
  Users,
  TrendingUp,
  Award,
  CheckCircle2,
  Download,
  AlertTriangle,
  BarChart3,
} from 'lucide-react';
import { LABS } from '../../data/curriculum';
import { useLab } from '../../context/LabContext';

export default function OverviewTab() {
  const { students, quizzes, currentStudent, triggerSound } = useLab();

  const stats = useMemo(() => {
    let preSumPct = 0;
    let preCount = 0;
    let postSumPct = 0;
    let postCount = 0;
    let missionsSum = 0;
    const totalPossibleMissions = LABS.reduce((s, l) => s + l.missions.length, 0);

    const labAverages = LABS.map((lab) => {
      let lPre = 0;
      let lPreN = 0;
      let lPost = 0;
      let lPostN = 0;
      students.forEach((stu) => {
        const sc = stu.scores?.[lab.id];
        if (!sc) return;
        const fallbackTot = quizzes[lab.id]?.length || 5;
        const preTot = sc.preTotal || sc.total || fallbackTot;
        const postTot = sc.postTotal || sc.total || fallbackTot;
        if (sc.pre !== undefined && preTot > 0) {
          lPre += Math.min(100, Math.max(0, (sc.pre / preTot) * 100));
          lPreN += 1;
        }
        if (sc.post !== undefined && postTot > 0) {
          lPost += Math.min(100, Math.max(0, (sc.post / postTot) * 100));
          lPostN += 1;
        }
      });
      return {
        id: lab.id,
        title: lab.title,
        color: lab.color,
        avgPre: lPreN ? Math.min(100, Math.round(lPre / lPreN)) : 0,
        avgPost: lPostN ? Math.min(100, Math.round(lPost / lPostN)) : 0,
        preAttempts: lPreN,
        postAttempts: lPostN,
      };
    });

    students.forEach((stu) => {
      missionsSum += stu.completedMissions.length;
      LABS.forEach((lab) => {
        const sc = stu.scores?.[lab.id];
        if (!sc) return;
        const fallbackTot = quizzes[lab.id]?.length || 5;
        const preTot = sc.preTotal || sc.total || fallbackTot;
        const postTot = sc.postTotal || sc.total || fallbackTot;
        if (sc.pre !== undefined && preTot > 0) {
          preSumPct += Math.min(100, Math.max(0, (sc.pre / preTot) * 100));
          preCount += 1;
        }
        if (sc.post !== undefined && postTot > 0) {
          postSumPct += Math.min(100, Math.max(0, (sc.post / postTot) * 100));
          postCount += 1;
        }
      });
    });

    // Item analysis across postAnswers (supports question-ID map and legacy array)
    const itemStats = [];
    LABS.forEach((lab) => {
      const qList = quizzes[lab.id] || [];
      qList.forEach((q, qIdx) => {
        let attempts = 0;
        let wrong = 0;
        students.forEach((stu) => {
          const ans = stu.scores?.[lab.id]?.postAnswers;
          let chosen;
          if (Array.isArray(ans)) {
            chosen = ans[qIdx];
          } else if (ans && typeof ans === 'object') {
            chosen = ans[q.id];
          }
          if (chosen !== undefined) {
            attempts += 1;
            if (chosen !== q.correctIndex) wrong += 1;
          }
        });
        if (attempts > 0) {
          itemStats.push({
            id: q.id,
            labTitle: lab.title,
            question: q.question,
            wrongPct: Math.round((wrong / attempts) * 100),
            wrong,
            attempts,
          });
        }
      });
    });

    itemStats.sort((a, b) => b.wrongPct - a.wrongPct);

    const avgPre = preCount ? Math.round(preSumPct / preCount) : 0;
    const avgPost = postCount ? Math.round(postSumPct / postCount) : 0;
    const avgMissionPct = students.length
      ? Math.round((missionsSum / (students.length * totalPossibleMissions)) * 100)
      : 0;

    return {
      avgPre,
      avgPost,
      gain: avgPost - avgPre,
      avgMissionPct,
      labAverages,
      hardestItems: itemStats.filter((x) => x.wrong > 0).slice(0, 4),
      totalPossibleMissions,
    };
  }, [students, quizzes]);

  const handleExportCSV = () => {
    triggerSound('success');
    const headers = [
      'เลขที่',
      'ชื่อ-สกุล',
      'ระดับชั้น',
      ...LABS.flatMap((l) => [`${l.title} (ก่อนเรียน)`, `${l.title} (หลังเรียน)`]),
      'ภารกิจที่สำเร็จ',
    ];
    const rows = students.map((s) => [
      s.number,
      s.name,
      s.grade,
      ...LABS.flatMap((l) => [s.scores?.[l.id]?.pre ?? '-', s.scores?.[l.id]?.post ?? '-']),
      `${s.completedMissions.length} จาก ${stats.totalPossibleMissions}`,
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'รายงานคะแนน_วิทย์คิดสนุกLab.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>นักเรียนทั้งหมด</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">{students.length} คน</div>
          <div className="text-[11px] text-slate-500 mt-1">รวมข้อมูลสดของผู้เรียนปัจจุบัน</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>เฉลี่ยก่อนเรียน → หลังเรียน</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            {stats.avgPre}% → <span className="text-emerald-600">{stats.avgPost}%</span>
          </div>
          <div
            className={`text-[11px] font-bold mt-1 ${
              stats.gain < 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            พัฒนาการเฉลี่ย {stats.gain >= 0 ? `+${stats.gain}%` : `${stats.gain}%`}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>อัตราทำภารกิจแล็บสำเร็จ</span>
            <CheckCircle2 className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-extrabold text-indigo-600 mt-2">{stats.avgMissionPct}%</div>
          <div className="text-[11px] text-slate-500 mt-1">
            เฉลี่ยจาก {stats.totalPossibleMissions} ภารกิจทดลอง
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 text-xs font-bold">
            <span>ส่งออกรายงานคะแนน</span>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <button
            onClick={handleExportCSV}
            className="mt-3 w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            ดาวน์โหลด CSV (Excel)
          </button>
        </div>
      </div>

      {/* Charts + Item Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Per-Lab Pre vs Post Comparison */}
        <div className="lg:col-span-7 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-card space-y-4">
          <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
            เปรียบเทียบคะแนนเฉลี่ย ก่อนเรียน vs หลังเรียน (รายบท)
          </h3>

          <div className="space-y-5">
            {stats.labAverages.map((item) => {
              const hasPre = item.preAttempts > 0;
              const hasPost = item.postAttempts > 0;
              const diff = item.avgPost - item.avgPre;
              const preWidth = hasPre ? Math.min(100, Math.max(0, item.avgPre)) : 0;
              const postWidth = hasPost ? Math.min(100, Math.max(0, item.avgPost)) : 0;

              return (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-800">
                    <span>{item.title}</span>
                    {!hasPre && !hasPost ? (
                      <span className="text-slate-400 font-semibold whitespace-nowrap">
                        ยังไม่มีข้อมูล
                      </span>
                    ) : !hasPre || !hasPost ? (
                      <span className="text-slate-500 font-semibold whitespace-nowrap">
                        รอข้อมูลเปรียบเทียบ
                      </span>
                    ) : (
                      <span
                        className={`whitespace-nowrap ${
                          diff > 0
                            ? 'text-emerald-700'
                            : diff < 0
                            ? 'text-rose-600'
                            : 'text-slate-600'
                        }`}
                      >
                        {diff >= 0 ? `+${diff}%` : `${diff}%`} พัฒนาการ
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500 w-16 shrink-0">ก่อนเรียน</span>
                      <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-400 rounded-full transition-all"
                          style={{ width: `${preWidth}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-600 w-9 text-right whitespace-nowrap">
                        {hasPre ? `${item.avgPre}%` : '—'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-emerald-700 font-bold w-16 shrink-0">
                        หลังเรียน
                      </span>
                      <div className="flex-1 h-3 bg-emerald-50 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all"
                          style={{ width: `${postWidth}%` }}
                        />
                      </div>
                      <span className="text-xs font-extrabold text-emerald-700 w-9 text-right whitespace-nowrap">
                        {hasPost ? `${item.avgPost}%` : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Item Analysis */}
        <div className="lg:col-span-5 bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-card space-y-3.5">
          <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            ข้อสอบที่นักเรียนตอบผิดบ่อย (ควรสอนเสริม)
          </h3>

          {stats.hardestItems.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-slate-50 text-xs text-slate-500">
              ยังไม่มีข้อมูลข้อที่ตอบผิด — นักเรียนทำได้ดีมากครับ!
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.hardestItems.map((it) => (
                <div
                  key={it.id}
                  className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-amber-800">{it.labTitle}</span>
                    <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                      ตอบผิด {it.wrongPct}% ({it.wrong}/{it.attempts} คน)
                    </span>
                  </div>
                  <p className="text-xs text-slate-800 font-body line-clamp-2">{it.question}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Student Roster Score Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-card overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-extrabold text-slate-900 text-base">
            ตารางคะแนนรายบุคคล (ก่อนเรียน / หลังเรียน และภารกิจแล็บ)
          </h3>
          <span className="text-xs text-slate-500">
            คะแนนจากโหมดนักเรียนจะอัปเดตในตารางนี้ทันทีแบบเรียลไทม์
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 text-left font-bold whitespace-nowrap">เลขที่</th>
                <th className="py-3 px-4 text-left font-bold whitespace-nowrap">ชื่อ - สกุล</th>
                <th className="py-3 px-3 text-center font-bold whitespace-nowrap">ชั้น</th>
                {LABS.map((lab) => (
                  <th key={lab.id} className="py-3 px-2.5 text-center font-bold">
                    {lab.title}
                    <br />
                    <span className="text-[10px] font-normal text-slate-500 whitespace-nowrap">
                      (ก่อน → หลัง)
                    </span>
                  </th>
                ))}
                <th className="py-3 px-4 text-right font-bold whitespace-nowrap">ภารกิจแล็บ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((stu) => {
                const isActive = stu.id === currentStudent.id;
                const renderScoreCell = (labId) => {
                  const sc = stu.scores?.[labId];
                  if (!sc || (sc.pre === undefined && sc.post === undefined)) {
                    return <span className="text-slate-300">—</span>;
                  }
                  const pre = sc.pre !== undefined ? sc.pre : '-';
                  const post = sc.post !== undefined ? sc.post : '-';
                  const improved =
                    sc.pre !== undefined && sc.post !== undefined && sc.post > sc.pre;
                  return (
                    <span className="font-bold whitespace-nowrap">
                      <span className="text-slate-500">{pre}</span>
                      <span className="mx-1 text-slate-300">→</span>
                      <span className={improved ? 'text-emerald-600' : 'text-sky-700'}>{post}</span>
                    </span>
                  );
                };

                return (
                  <tr key={stu.id} className={isActive ? 'bg-sky-50/60' : 'bg-white hover:bg-slate-50'}>
                    <td className="py-3 px-4 font-bold text-slate-600 whitespace-nowrap">
                      {stu.number}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      <div className="flex items-center gap-2">
                        <span>{stu.name}</span>
                        {isActive && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-600 text-white font-bold whitespace-nowrap shrink-0">
                            กำลังใช้งาน
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-slate-600 whitespace-nowrap">
                      {stu.grade}
                    </td>
                    {LABS.map((lab) => (
                      <td key={lab.id} className="py-3 px-2.5 text-center whitespace-nowrap">
                        {renderScoreCell(lab.id)}
                      </td>
                    ))}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 font-bold text-xs whitespace-nowrap">
                        {stu.completedMissions.length}/{stats.totalPossibleMissions}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
