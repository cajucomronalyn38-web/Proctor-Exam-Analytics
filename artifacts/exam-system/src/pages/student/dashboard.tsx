import { Layout } from "@/components/layout/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useListExams, useListSessions, getListExamsQueryKey, getListSessionsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { ClipboardList, CheckCircle, Clock, TrendingUp, ChevronRight, AlertCircle } from "lucide-react";

const STATUS_BADGE: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700", scheduled: "bg-blue-100 text-blue-700",
  active: "bg-emerald-100 text-emerald-700", completed: "bg-purple-100 text-purple-700", cancelled: "bg-red-100 text-red-700",
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data: exams = [] } = useListExams({});
  const { data: sessions = [] } = useListSessions(
    user ? { studentId: user.id } : {},
    { query: { queryKey: getListSessionsQueryKey(user ? { studentId: user.id } : {}) } }
  );

  const availableExams = exams.filter(e => e.status === "active");
  const completedSessions = sessions.filter(s => s.status === "completed");
  const avgScore = completedSessions.length > 0
    ? completedSessions.reduce((sum, s) => sum + (s.score && s.totalPoints ? (s.score / s.totalPoints) * 100 : 0), 0) / completedSessions.length
    : null;

  return (
    <Layout title="Student Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Available Exams", value: availableExams.length, icon: <ClipboardList size={18}/>, color: "text-blue-600 bg-blue-50", href: "/student/exams" },
            { label: "Completed", value: completedSessions.length, icon: <CheckCircle size={18}/>, color: "text-emerald-600 bg-emerald-50", href: "/student/exams" },
            { label: "In Progress", value: sessions.filter(s=>s.status==="in_progress").length, icon: <Clock size={18}/>, color: "text-amber-600 bg-amber-50", href: "/student/exams" },
            { label: "Avg Score", value: avgScore !== null ? `${avgScore.toFixed(1)}%` : "N/A", icon: <TrendingUp size={18}/>, color: "text-purple-600 bg-purple-50", href: "/student/exams" },
          ].map(s=>(
            <Link key={s.label} href={s.href}>
              <a className="block bg-card border border-border rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className={`p-2 rounded-lg w-fit mb-3 ${s.color}`}>{s.icon}</div>
                <p className="text-2xl font-bold text-foreground">{s.value}</p>
                <p className="text-sm text-muted-foreground mt-0.5">{s.label}</p>
              </a>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-card border border-border rounded-lg p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Available Exams</h3>
              <Link href="/student/exams"><a className="text-xs text-primary hover:underline flex items-center gap-1">View all <ChevronRight size={12}/></a></Link>
            </div>
            <div className="space-y-2">
              {availableExams.slice(0,4).map(e=>(
                <Link key={e.id} href={`/student/exams/${e.id}/take`}>
                  <a className="flex items-center justify-between p-3 rounded-lg border border-border hover:border-primary hover:bg-primary/5 transition-colors">
                    <div>
                      <p className="text-sm font-medium text-foreground">{e.title}</p>
                      <p className="text-xs text-muted-foreground">{e.subject} · {e.durationMinutes} min · {e.questionCount??0} questions</p>
                    </div>
                    <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Take Exam</span>
                  </a>
                </Link>
              ))}
              {availableExams.length===0&&<p className="text-sm text-muted-foreground text-center py-6">No available exams right now</p>}
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-semibold text-foreground mb-4">Recent Results</h3>
            <div className="space-y-2">
              {completedSessions.slice(0,4).map(s=>{
                const pct = s.score && s.totalPoints ? Math.round((s.score/s.totalPoints)*100) : null;
                return (
                  <Link key={s.id} href={`/student/results/${s.id}`}>
                    <a className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                      <div>
                        <p className="text-sm font-medium text-foreground">{s.examTitle}</p>
                        <p className="text-xs text-muted-foreground">{s.completedAt?new Date(s.completedAt).toLocaleDateString():""}</p>
                      </div>
                      {pct !== null ? (
                        <span className={`text-sm font-bold ${pct>=70?"text-emerald-600":pct>=50?"text-amber-600":"text-red-600"}`}>{pct}%</span>
                      ) : <span className="text-xs text-muted-foreground">Pending</span>}
                    </a>
                  </Link>
                );
              })}
              {completedSessions.length===0&&<p className="text-sm text-muted-foreground text-center py-6">No completed exams yet</p>}
            </div>
          </div>
        </div>

        {sessions.filter(s=>s.status==="in_progress").length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle size={18} className="text-amber-600 mt-0.5 shrink-0"/>
            <div>
              <p className="text-sm font-medium text-amber-900">You have an exam in progress</p>
              <p className="text-xs text-amber-700 mt-0.5">Resume your exam session before the time runs out.</p>
              <Link href="/student/exams"><a className="text-xs text-amber-700 underline mt-1 inline-block">Go to Exams</a></Link>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
