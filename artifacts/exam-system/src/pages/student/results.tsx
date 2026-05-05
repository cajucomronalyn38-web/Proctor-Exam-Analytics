import { useRoute, Link } from "wouter";
import { Layout } from "@/components/layout/sidebar";
import { useGetSession, getGetSessionQueryKey } from "@workspace/api-client-react";
import { CheckCircle, XCircle, AlertTriangle, Clock, Award, ChevronLeft, BarChart2 } from "lucide-react";

export default function ExamResults() {
  const [, params] = useRoute("/student/results/:sessionId");
  const sessionId = Number(params?.sessionId);
  const { data: session } = useGetSession(sessionId, { query: { queryKey: getGetSessionQueryKey(sessionId), enabled: !!sessionId } });

  const score = session?.score ?? 0;
  const total = session?.totalPoints ?? 0;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = session?.passed ?? false;

  const getColor = (p: number) => p >= 80 ? "text-emerald-600" : p >= 60 ? "text-amber-600" : "text-red-600";
  const getBg = (p: number) => p >= 80 ? "bg-emerald-50 border-emerald-200" : p >= 60 ? "bg-amber-50 border-amber-200" : "bg-red-50 border-red-200";

  return (
    <Layout title="Exam Results">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link href="/student/exams"><a className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft size={16}/>Back to Exams</a></Link>

        {session && (
          <>
            <div className={`bg-card border rounded-xl p-6 text-center ${getBg(pct)}`}>
              <div className="flex items-center justify-center mb-4">
                {passed
                  ? <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center"><Award size={32} className="text-emerald-600"/></div>
                  : <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center"><XCircle size={32} className="text-red-600"/></div>
                }
              </div>
              <h2 className="text-3xl font-bold mb-1 {getColor(pct)}">{pct}%</h2>
              <p className="text-lg font-semibold text-foreground mb-1">{passed ? "Passed" : "Not Passed"}</p>
              <p className="text-sm text-muted-foreground">{score} / {total} points · {session.examTitle}</p>

              <div className="mt-4 grid grid-cols-3 gap-3">
                {[
                  { label: "Duration", value: `${Math.round((new Date(session.completedAt ?? Date.now()).getTime() - new Date(session.startedAt).getTime()) / 60000)} min` },
                  { label: "Violations", value: session.violationCount ?? 0 },
                  { label: "Passing Score", value: `${session.exam?.passingScore ?? 60}%` },
                ].map(s=>(
                  <div key={s.label} className="bg-white/60 rounded-lg p-3">
                    <p className="text-lg font-bold text-foreground">{s.value}</p>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {(session.violations?.length ?? 0) > 0 && (
              <div className="bg-card border border-border rounded-lg p-5">
                <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2"><AlertTriangle size={16} className="text-amber-500"/>Violations Recorded</h3>
                <div className="space-y-1.5">
                  {session.violations!.map((v: any) => (
                    <div key={v.id} className="flex items-center gap-3 text-sm py-2 border-b border-border last:border-0">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                        v.severity==="critical"?"bg-red-100 text-red-700":v.severity==="high"?"bg-orange-100 text-orange-700":"bg-yellow-100 text-yellow-700"
                      }`}>{v.severity}</span>
                      <span className="text-foreground">{v.type.replace(/_/g," ")}</span>
                      <span className="ml-auto text-muted-foreground text-xs">{new Date(v.timestamp).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(session.answers?.length ?? 0) > 0 && (
              <div className="bg-card border border-border rounded-lg p-5">
                <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2"><BarChart2 size={16}/>Answer Review</h3>
                <div className="space-y-3">
                  {session.answers!.map((a: any, i: number) => {
                    const correct = a.isCorrect === true;
                    const pending = a.isCorrect === null || a.isCorrect === undefined;
                    return (
                      <div key={a.id} className={`p-4 rounded-lg border ${correct?"bg-emerald-50 border-emerald-100":pending?"bg-muted border-border":"bg-red-50 border-red-100"}`}>
                        <div className="flex items-start gap-2 mb-2">
                          <span className="text-xs font-bold text-muted-foreground bg-white px-2 py-0.5 rounded mt-0.5">Q{i+1}</span>
                          <p className="text-sm text-foreground">{a.questionText ?? `Question ${a.questionId}`}</p>
                          {correct && <CheckCircle size={15} className="text-emerald-600 shrink-0 ml-auto mt-0.5"/>}
                          {!correct && !pending && <XCircle size={15} className="text-red-600 shrink-0 ml-auto mt-0.5"/>}
                          {pending && <Clock size={15} className="text-muted-foreground shrink-0 ml-auto mt-0.5"/>}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs text-muted-foreground">Your answer:</span>
                          <span className="text-xs font-medium text-foreground bg-white px-2 py-0.5 rounded">{a.answer || "—"}</span>
                          {a.pointsEarned !== null && a.pointsEarned !== undefined && (
                            <span className={`text-xs font-bold ml-auto ${correct?"text-emerald-600":"text-red-600"}`}>{a.pointsEarned} pts</span>
                          )}
                        </div>
                        {a.feedback && <p className="text-xs text-indigo-600 mt-1.5 italic">Teacher: {a.feedback}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
