import { Layout } from "@/components/layout/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useListExams, useListSessions, getListSessionsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Clock, FileText, Shield, ChevronRight, CheckCircle } from "lucide-react";

export default function StudentExams() {
  const { user } = useAuth();
  const { data: exams = [] } = useListExams({});
  const { data: sessions = [] } = useListSessions(
    user ? { studentId: user.id } : {},
    { query: { queryKey: getListSessionsQueryKey(user ? { studentId: user.id } : {}) } }
  );

  const sessionByExam = new Map(sessions.map(s => [s.examId, s]));
  const available = exams.filter(e => e.status === "active");
  const upcoming = exams.filter(e => e.status === "scheduled");
  const pastSessions = sessions.filter(s => s.status === "completed");

  return (
    <Layout title="My Exams">
      <div className="space-y-6">
        {available.length > 0 && (
          <section>
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />Available Now
            </h3>
            <div className="space-y-2">
              {available.map(e => {
                const session = sessionByExam.get(e.id);
                const isInProgress = session?.status === "in_progress";
                const isDone = session?.status === "completed";
                return (
                  <div key={e.id} className="bg-card border border-border rounded-lg p-4 flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-foreground">{e.title}</h4>
                        {e.proctored && <span className="flex items-center gap-1 text-xs text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded"><Shield size={10}/>Proctored</span>}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{e.subject}</span>
                        <span className="flex items-center gap-1"><Clock size={10}/>{e.durationMinutes} min</span>
                        <span className="flex items-center gap-1"><FileText size={10}/>{e.questionCount??0} questions</span>
                        {e.passingScore && <span>Pass: {e.passingScore}%</span>}
                      </div>
                    </div>
                    {isDone ? (
                      <Link href={`/student/results/${session!.id}`}>
                        <a className="flex items-center gap-1.5 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-medium hover:bg-emerald-100 transition-colors">
                          <CheckCircle size={14}/>View Results
                        </a>
                      </Link>
                    ) : (
                      <Link href={`/student/exams/${e.id}/take`}>
                        <a className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${isInProgress?"bg-amber-50 text-amber-700 hover:bg-amber-100":"bg-primary text-primary-foreground hover:opacity-90"}`}>
                          {isInProgress ? "Resume" : "Start Exam"} <ChevronRight size={14}/>
                        </a>
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {upcoming.length > 0 && (
          <section>
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <Clock size={16} className="text-blue-500"/>Upcoming
            </h3>
            <div className="space-y-2">
              {upcoming.map(e=>(
                <div key={e.id} className="bg-card border border-border rounded-lg p-4 opacity-70">
                  <h4 className="font-semibold text-foreground">{e.title}</h4>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                    <span>{e.subject}</span>
                    <span>{e.durationMinutes} min</span>
                    {e.startTime&&<span>Starts: {new Date(e.startTime).toLocaleString()}</span>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <CheckCircle size={16} className="text-purple-500"/>Completed ({pastSessions.length})
          </h3>
          <div className="space-y-2">
            {pastSessions.map(s=>{
              const pct = s.score && s.totalPoints ? Math.round((s.score/s.totalPoints)*100) : null;
              return (
                <Link key={s.id} href={`/student/results/${s.id}`}>
                  <a className="flex items-center justify-between bg-card border border-border rounded-lg p-4 hover:border-primary transition-colors">
                    <div>
                      <p className="font-medium text-sm text-foreground">{s.examTitle}</p>
                      <p className="text-xs text-muted-foreground">{s.completedAt ? new Date(s.completedAt).toLocaleString() : ""}</p>
                    </div>
                    {pct !== null ? (
                      <div className="flex items-center gap-2">
                        <span className={`text-lg font-bold ${pct>=70?"text-emerald-600":pct>=50?"text-amber-600":"text-red-600"}`}>{pct}%</span>
                        <ChevronRight size={16} className="text-muted-foreground"/>
                      </div>
                    ) : <span className="text-xs text-muted-foreground">Pending grading</span>}
                  </a>
                </Link>
              );
            })}
            {pastSessions.length===0 && available.length===0 && upcoming.length===0 && (
              <div className="text-center py-12 text-muted-foreground">
                <FileText size={40} className="mx-auto mb-3 opacity-30"/>
                <p>No exams available right now</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
