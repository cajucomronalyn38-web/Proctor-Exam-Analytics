import { useState } from "react";
import { Layout } from "@/components/layout/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useListSessions, useListViolations, getListSessionsQueryKey, getListViolationsQueryKey } from "@workspace/api-client-react";
import { User, Mail, Shield, TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";

export default function StudentProfile() {
  const { user } = useAuth();
  const { data: sessions = [] } = useListSessions(
    user ? { studentId: user.id } : {},
    { query: { queryKey: getListSessionsQueryKey(user ? { studentId: user.id } : {}), enabled: !!user } }
  );
  const { data: violations = [] } = useListViolations(
    user ? { studentId: user.id } : {},
    { query: { queryKey: getListViolationsQueryKey(user ? { studentId: user.id } : {}), enabled: !!user } }
  );

  const completedSessions = sessions.filter(s => s.status === "completed");
  const totalScore = completedSessions.reduce((sum, s) => sum + (s.score ?? 0), 0);
  const totalPoints = completedSessions.reduce((sum, s) => sum + (s.totalPoints ?? 0), 0);
  const avgPct = totalPoints > 0 ? Math.round((totalScore / totalPoints) * 100) : null;
  const passedCount = completedSessions.filter(s => s.passed).length;

  if (!user) return null;

  return (
    <Layout title="My Profile">
      <div className="max-w-2xl space-y-6">
        <div className="bg-card border border-border rounded-lg p-6">
          <div className="flex items-start gap-5">
            <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-2xl font-bold">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground">{user.name}</h2>
              <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5"><Mail size={13}/>{user.email}</p>
              <span className="inline-block mt-2 px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded text-xs font-semibold capitalize">{user.role}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Exams Taken", value: completedSessions.length, icon: <CheckCircle size={18}/>, color: "text-emerald-600 bg-emerald-50" },
            { label: "Avg Score", value: avgPct !== null ? `${avgPct}%` : "N/A", icon: <TrendingUp size={18}/>, color: "text-blue-600 bg-blue-50" },
            { label: "Passed", value: passedCount, icon: <Shield size={18}/>, color: "text-indigo-600 bg-indigo-50" },
            { label: "Violations", value: violations.length, icon: <AlertTriangle size={18}/>, color: violations.length > 0 ? "text-rose-600 bg-rose-50" : "text-muted-foreground bg-muted" },
          ].map(s => (
            <div key={s.label} className="bg-card border border-border rounded-lg p-4">
              <div className={`p-2 rounded-lg w-fit mb-2 ${s.color}`}>{s.icon}</div>
              <p className="text-xl font-bold text-foreground">{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-card border border-border rounded-lg p-5">
          <h3 className="font-semibold text-foreground mb-4">Exam History</h3>
          <div className="space-y-2">
            {completedSessions.map(s => {
              const pct = s.score && s.totalPoints ? Math.round((s.score / s.totalPoints) * 100) : null;
              return (
                <div key={s.id} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                  <div>
                    <p className="text-sm font-medium text-foreground">{s.examTitle}</p>
                    <p className="text-xs text-muted-foreground">{s.completedAt ? new Date(s.completedAt).toLocaleDateString() : ""}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {pct !== null && <span className={`text-sm font-bold ${pct>=70?"text-emerald-600":pct>=50?"text-amber-600":"text-red-600"}`}>{pct}%</span>}
                    <span className={`text-xs px-2 py-0.5 rounded font-medium ${s.passed ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>{s.passed ? "Passed" : "Failed"}</span>
                  </div>
                </div>
              );
            })}
            {completedSessions.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No exam history yet</p>}
          </div>
        </div>

        {violations.length > 0 && (
          <div className="bg-card border border-rose-200 rounded-lg p-5">
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2"><AlertTriangle size={16} className="text-rose-500"/>Violation Record</h3>
            <div className="space-y-2">
              {violations.slice(0,5).map(v => (
                <div key={v.id} className="flex items-center gap-3 text-sm">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                    v.severity==="critical"?"bg-red-100 text-red-700":v.severity==="high"?"bg-orange-100 text-orange-700":"bg-yellow-100 text-yellow-700"
                  }`}>{v.severity}</span>
                  <span className="text-foreground capitalize">{v.type.replace(/_/g," ")}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{new Date(v.timestamp).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
