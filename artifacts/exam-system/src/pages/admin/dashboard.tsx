import { Layout } from "@/components/layout/sidebar";
import { useGetSystemAnalytics, useGetViolationSummary } from "@workspace/api-client-react";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { Users, FileText, AlertTriangle, TrendingUp, Shield, Activity } from "lucide-react";

const COLORS = ["#3b82f6","#22c55e","#f59e0b","#ef4444","#8b5cf6"];

export default function AdminDashboard() {
  const { data: analytics } = useGetSystemAnalytics();
  const { data: violations } = useGetViolationSummary();

  const stats = [
    { label: "Total Users", value: analytics?.totalUsers ?? 0, sub: `${analytics?.totalStudents ?? 0} students, ${analytics?.totalTeachers ?? 0} teachers`, icon: <Users size={20} />, color: "text-blue-600 bg-blue-50" },
    { label: "Total Exams", value: analytics?.totalExams ?? 0, sub: `${analytics?.activeExams ?? 0} active now`, icon: <FileText size={20} />, color: "text-indigo-600 bg-indigo-50" },
    { label: "Avg Score", value: analytics?.averageScore ? `${analytics.averageScore.toFixed(1)}%` : "N/A", sub: "across all sessions", icon: <TrendingUp size={20} />, color: "text-emerald-600 bg-emerald-50" },
    { label: "Violations", value: analytics?.totalViolations ?? 0, sub: `${violations?.criticalViolations ?? 0} critical`, icon: <AlertTriangle size={20} />, color: "text-rose-600 bg-rose-50" },
  ];

  return (
    <Layout title="System Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-start justify-between mb-3">
                <div className={`p-2 rounded-lg ${s.color}`}>{s.icon}</div>
              </div>
              <p className="text-2xl font-bold text-foreground">{s.value}</p>
              <p className="text-sm font-medium text-foreground mt-0.5">{s.label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.sub}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2"><Activity size={16} /> Score Distribution</h3>
            {analytics?.scoreDistribution?.length ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={analytics.scoreDistribution}>
                  <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>}
          </div>

          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2"><Shield size={16} /> Violations by Type</h3>
            {violations?.byType?.length ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={violations.byType} dataKey="count" nameKey="type" cx="50%" cy="50%" outerRadius={80} label={({ type, percentage }) => `${type.replace(/_/g,' ')} ${percentage}%`} labelLine={false}>
                    {violations.byType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No violations logged</div>}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-semibold text-foreground mb-4">Exams by Status</h3>
            <div className="space-y-2">
              {(analytics?.examsByStatus ?? []).map((e) => (
                <div key={e.status} className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground capitalize w-20">{e.status}</span>
                  <div className="flex-1 bg-muted rounded-full h-2">
                    <div className="bg-primary rounded-full h-2" style={{ width: `${analytics?.totalExams ? (e.count / analytics.totalExams) * 100 : 0}%` }} />
                  </div>
                  <span className="text-sm font-medium text-foreground w-6 text-right">{e.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-semibold text-foreground mb-4">Recent Activity</h3>
            <div className="space-y-3">
              {(analytics?.recentActivity ?? []).map((a, i) => (
                <div key={i} className="flex items-start gap-3 text-sm">
                  <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                  <div>
                    <p className="text-foreground">{a.description}</p>
                    <p className="text-xs text-muted-foreground">{new Date(a.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
