import { Layout } from "@/components/layout/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useListExams, useListSessions, useListViolations, getListExamsQueryKey, getListSessionsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { FileText, Eye, CheckSquare, AlertTriangle, Clock, ChevronRight } from "lucide-react";

const STATUS_BADGE: Record<string, string> = {
  draft: "bg-muted text-muted-foreground",
  scheduled: "bg-blue-100 text-blue-700",
  active: "bg-emerald-100 text-emerald-700",
  completed: "bg-purple-100 text-purple-700",
  cancelled: "bg-red-100 text-red-700",
};

export default function TeacherDashboard() {
  const { user } = useAuth();
  const params = user ? { teacherId: user.id } : {};
  const { data: exams = [] } = useListExams(params, { query: { queryKey: getListExamsQueryKey(params) } });
  const { data: sessions = [] } = useListSessions({}, { query: { queryKey: getListSessionsQueryKey({}) } });
  const { data: violations = [] } = useListViolations({});

  const activeExams = exams.filter(e => e.status === "active");
  const completedSessions = sessions.filter(s => s.status === "completed");
  const pendingGrading = completedSessions.filter(s => {
    const exam = exams.find(e => e.id === s.examId);
    return exam && (exam.questionCount ?? 0) > 0;
  });
  const recentViolations = violations.slice(0, 5);

  return (
    <Layout title="Teacher Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "My Exams", value: exams.length, icon: <FileText size={18}/>, color: "text-indigo-600 bg-indigo-50", href: "/teacher/exams" },
            { label: "Active Now", value: activeExams.length, icon: <Eye size={18}/>, color: "text-emerald-600 bg-emerald-50", href: "/teacher/proctoring" },
            { label: "Pending Grading", value: pendingGrading.length, icon: <CheckSquare size={18}/>, color: "text-amber-600 bg-amber-50", href: "/teacher/grading" },
            { label: "Violations Today", value: violations.length, icon: <AlertTriangle size={18}/>, color: "text-rose-600 bg-rose-50", href: "/teacher/proctoring" },
          ].map(s=>(
            <Link key={s.label} href={s.href}>
              <a className="block bg-card border border-border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer">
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
              <h3 className="font-semibold text-foreground">My Exams</h3>
              <Link href="/teacher/exams"><a className="text-xs text-primary hover:underline flex items-center gap-1">View all <ChevronRight size={12}/></a></Link>
            </div>
            <div className="space-y-2">
              {exams.slice(0,5).map(e=>(
                <Link key={e.id} href={`/teacher/exams/${e.id}`}>
                  <a className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors border border-transparent hover:border-border">
                    <div>
                      <p className="text-sm font-medium text-foreground">{e.title}</p>
                      <p className="text-xs text-muted-foreground">{e.subject} · {e.questionCount ?? 0} questions</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${STATUS_BADGE[e.status]}`}>{e.status}</span>
                  </a>
                </Link>
              ))}
              {exams.length===0&&<p className="text-sm text-muted-foreground text-center py-4">No exams yet. <Link href="/teacher/exams"><a className="text-primary hover:underline">Create one</a></Link></p>}
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">Recent Violations</h3>
              <Link href="/teacher/proctoring"><a className="text-xs text-primary hover:underline flex items-center gap-1">Monitor <ChevronRight size={12}/></a></Link>
            </div>
            <div className="space-y-2">
              {recentViolations.map(v=>(
                <div key={v.id} className="flex items-start gap-3 p-3 rounded-lg bg-rose-50 border border-rose-100">
                  <AlertTriangle size={14} className="text-rose-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{v.studentName}</p>
                    <p className="text-xs text-muted-foreground">{v.type.replace(/_/g," ")} · {v.examTitle}</p>
                    <p className="text-xs text-rose-600 font-medium capitalize">{v.severity}</p>
                  </div>
                  <span className="ml-auto text-xs text-muted-foreground flex items-center gap-1 shrink-0"><Clock size={10}/>{new Date(v.timestamp).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</span>
                </div>
              ))}
              {recentViolations.length===0&&<p className="text-sm text-muted-foreground text-center py-4">No violations recorded</p>}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
