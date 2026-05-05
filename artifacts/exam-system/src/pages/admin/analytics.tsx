import { Layout } from "@/components/layout/sidebar";
import { useGetSystemAnalytics, useGetViolationSummary } from "@workspace/api-client-react";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

const COLORS = ["#3b82f6","#22c55e","#f59e0b","#ef4444","#8b5cf6","#06b6d4"];

export default function AdminAnalytics() {
  const { data: analytics } = useGetSystemAnalytics();
  const { data: violations } = useGetViolationSummary();

  return (
    <Layout title="System-wide Descriptive Analytics">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label:"Total Users", value: analytics?.totalUsers??0 },
            { label:"Exams Completed", value: analytics?.completedExams??0 },
            { label:"Avg Score", value: analytics?.averageScore ? `${analytics.averageScore.toFixed(1)}%` : "N/A" },
            { label:"Total Violations", value: analytics?.totalViolations??0 },
          ].map(s=>(
            <div key={s.label} className="bg-card border border-border rounded-lg p-4 text-center">
              <p className="text-3xl font-bold text-primary">{s.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-semibold text-foreground mb-4">Score Distribution Across All Exams</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={analytics?.scoreDistribution??[]}>
                <XAxis dataKey="range" tick={{fontSize:11}} />
                <YAxis tick={{fontSize:11}} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#3b82f6" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-semibold text-foreground mb-4">Exam Status Breakdown</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={analytics?.examsByStatus??[]} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={80} label={({status,count})=>`${status}: ${count}`}>
                  {(analytics?.examsByStatus??[]).map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-semibold text-foreground mb-4">Violations by Type</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={(violations?.byType??[]).map(t=>({...t,type:t.type.replace(/_/g,' ')}))} layout="vertical">
                <XAxis type="number" tick={{fontSize:11}} />
                <YAxis dataKey="type" type="category" tick={{fontSize:10}} width={110} />
                <Tooltip />
                <Bar dataKey="count" name="Count" fill="#ef4444" radius={[0,3,3,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-semibold text-foreground mb-4">Violations by Severity</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={violations?.bySeverity??[]} dataKey="count" nameKey="severity" cx="50%" cy="50%" outerRadius={80}>
                  {(violations?.bySeverity??[]).map((_,i)=><Cell key={i} fill={["#ef4444","#f97316","#eab308","#3b82f6"][i%4]}/>)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {(violations?.topOffenders?.length??0) > 0 && (
          <div className="bg-card border border-border rounded-lg p-5">
            <h3 className="font-semibold text-foreground mb-4">Top Violation Offenders</h3>
            <div className="space-y-3">
              {violations!.topOffenders!.map((o,i)=>(
                <div key={o.studentId} className="flex items-center gap-4">
                  <span className="text-sm font-medium text-muted-foreground w-5">#{i+1}</span>
                  <div className="w-7 h-7 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center text-xs font-bold">{o.studentName?.charAt(0)}</div>
                  <span className="flex-1 text-sm text-foreground">{o.studentName}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-muted rounded-full h-1.5">
                      <div className="bg-rose-500 rounded-full h-1.5" style={{width:`${Math.min((o.violationCount/(violations!.topOffenders![0]?.violationCount??1))*100,100)}%`}} />
                    </div>
                    <span className="text-sm font-semibold text-rose-600 w-8 text-right">{o.violationCount}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
