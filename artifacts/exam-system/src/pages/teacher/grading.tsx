import { useState } from "react";
import { Layout } from "@/components/layout/sidebar";
import { useListSessions, useGetSession, useGradeSession, getListSessionsQueryKey, getGetSessionQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckSquare, ChevronLeft, Save } from "lucide-react";

export default function TeacherGrading() {
  const qc = useQueryClient();
  const [selectedSession, setSelectedSession] = useState<number | null>(null);
  const [grades, setGrades] = useState<Record<number, { points: number; feedback: string }>>({});
  const [overallFeedback, setOverallFeedback] = useState("");

  const { data: sessions = [] } = useListSessions({ status: "completed" }, { query: { queryKey: getListSessionsQueryKey({ status: "completed" }) } });
  const { data: sessionDetail } = useGetSession(selectedSession!, { query: { queryKey: getGetSessionQueryKey(selectedSession!), enabled: !!selectedSession } });
  const gradeMutation = useGradeSession({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: ["listSessions"] }); setSelectedSession(null); setGrades({}); setOverallFeedback(""); } } });

  const needsGrading = sessions.filter(s => {
    if (!s.score && s.status === "completed") return true;
    return false;
  });

  const initGrades = (answers: any[]) => {
    const g: Record<number, { points: number; feedback: string }> = {};
    answers.forEach(a => { g[a.id] = { points: a.pointsEarned ?? 0, feedback: a.feedback ?? "" }; });
    setGrades(g);
  };

  const handleGrade = () => {
    if (!selectedSession) return;
    gradeMutation.mutate({
      id: selectedSession,
      data: {
        grades: Object.entries(grades).map(([id, g]) => ({ answerId: Number(id), points: g.points, feedback: g.feedback })),
        feedback: overallFeedback,
      },
    });
  };

  return (
    <Layout title="Grade Student Responses">
      {!selectedSession ? (
        <div className="space-y-4">
          <h3 className="font-semibold text-foreground">Completed Sessions ({sessions.length})</h3>
          <div className="space-y-2">
            {sessions.map(s=>(
              <button key={s.id} onClick={()=>{setSelectedSession(s.id);}} className="w-full text-left bg-card border border-border rounded-lg p-4 hover:border-primary transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-foreground">{s.studentName}</p>
                    <p className="text-xs text-muted-foreground">{s.examTitle} · Completed {s.completedAt ? new Date(s.completedAt).toLocaleString() : "unknown"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {s.score!==undefined&&s.score!==null&&s.totalPoints?(
                      <span className="text-sm font-semibold text-foreground">{s.score}/{s.totalPoints}</span>
                    ):<span className="text-xs text-amber-600 font-medium px-2 py-0.5 bg-amber-50 rounded">Needs grading</span>}
                    <ChevronLeft size={16} className="rotate-180 text-muted-foreground"/>
                  </div>
                </div>
              </button>
            ))}
            {sessions.length===0&&<div className="text-center py-12 text-muted-foreground"><CheckSquare size={40} className="mx-auto mb-3 opacity-30"/><p>No completed sessions yet</p></div>}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <button onClick={()=>{setSelectedSession(null);setGrades({});}} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ChevronLeft size={16}/>Back to sessions
          </button>
          {sessionDetail&&(
            <>
              <div className="bg-card border border-border rounded-lg p-4">
                <h3 className="font-semibold text-foreground">{sessionDetail.studentName}</h3>
                <p className="text-sm text-muted-foreground">{sessionDetail.examTitle} · Submitted {sessionDetail.completedAt?new Date(sessionDetail.completedAt).toLocaleString():"N/A"}</p>
              </div>
              <div className="space-y-3">
                {(sessionDetail.answers??[]).map((a:any, i:number)=>{
                  const q = sessionDetail.exam?.questions?.find((q:any)=>q.id===a.questionId);
                  return (
                    <div key={a.id} className="bg-card border border-border rounded-lg p-4 space-y-3">
                      <div className="flex items-start gap-2">
                        <span className="text-xs font-bold text-muted-foreground bg-muted px-2 py-1 rounded">Q{i+1}</span>
                        <p className="text-sm text-foreground">{q?.text ?? a.questionText ?? `Question ${a.questionId}`}</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-3">
                        <p className="text-xs text-muted-foreground mb-1">Student Answer:</p>
                        <p className="text-sm text-foreground">{a.answer}</p>
                      </div>
                      {q?.correctAnswer&&<p className="text-xs text-emerald-600">Expected: {q.correctAnswer}</p>}
                      <div className="flex items-center gap-3">
                        <div>
                          <label className="block text-xs font-medium text-foreground mb-1">Points (max {q?.points??"-"})</label>
                          <input type="number" min={0} max={q?.points??100} step={0.5}
                            value={grades[a.id]?.points ?? a.pointsEarned ?? 0}
                            onChange={e=>setGrades(p=>({...p,[a.id]:{...p[a.id],points:Number(e.target.value)}}))}
                            className="w-24 border border-input rounded px-2 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"/>
                        </div>
                        <div className="flex-1">
                          <label className="block text-xs font-medium text-foreground mb-1">Feedback (optional)</label>
                          <input value={grades[a.id]?.feedback ?? a.feedback ?? ""}
                            onChange={e=>setGrades(p=>({...p,[a.id]:{...p[a.id],feedback:e.target.value}}))}
                            placeholder="Add feedback..."
                            className="w-full border border-input rounded px-2 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"/>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">Overall Feedback</label>
                <textarea value={overallFeedback} onChange={e=>setOverallFeedback(e.target.value)} rows={3} placeholder="Overall comments for the student..."
                  className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"/>
              </div>
              <button onClick={handleGrade} disabled={gradeMutation.isPending}
                className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-60">
                <Save size={15}/>{gradeMutation.isPending?"Saving...":"Save Grades"}
              </button>
            </>
          )}
        </div>
      )}
    </Layout>
  );
}
