import { Layout } from "@/components/layout/sidebar";
import { useListSessions, useListViolations, getListSessionsQueryKey, getListViolationsQueryKey } from "@workspace/api-client-react";
import { useState } from "react";
import { Eye, AlertTriangle, Clock, User, RefreshCw } from "lucide-react";

const SEVERITY_BADGE: Record<string, string> = {
  critical: "bg-red-100 text-red-700", high: "bg-orange-100 text-orange-700",
  medium: "bg-yellow-100 text-yellow-700", low: "bg-blue-100 text-blue-700",
};

export default function TeacherProctoring() {
  const [selectedSession, setSelectedSession] = useState<number | null>(null);

  const { data: activeSessions = [], dataUpdatedAt } = useListSessions(
    { status: "in_progress" },
    { query: { queryKey: getListSessionsQueryKey({ status: "in_progress" }), refetchInterval: 5000 } }
  );

  const { data: allViolations = [] } = useListViolations(
    selectedSession ? { sessionId: selectedSession } : {},
    { query: { queryKey: getListViolationsQueryKey(selectedSession ? { sessionId: selectedSession } : {}), refetchInterval: 5000 } }
  );

  const sessionViolations = selectedSession ? allViolations.filter(v => v.sessionId === selectedSession) : [];

  return (
    <Layout title="Live Proctoring Monitor">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-muted-foreground">Live monitoring · Auto-refreshes every 5s</span>
          </div>
          <span className="ml-auto text-xs text-muted-foreground">Last updated: {new Date(dataUpdatedAt).toLocaleTimeString()}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2"><Eye size={16}/>Active Sessions ({activeSessions.length})</h3>
            <div className="space-y-2">
              {activeSessions.map(s=>(
                <button key={s.id} onClick={()=>setSelectedSession(s.id===selectedSession?null:s.id)}
                  className={`w-full text-left bg-card border rounded-lg p-4 transition-all ${s.id===selectedSession?"border-primary shadow-md":"border-border hover:border-muted-foreground"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-sm text-foreground">{s.studentName ?? `Student #${s.studentId}`}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{s.examTitle ?? `Exam #${s.examId}`}</p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock size={10}/>Started {new Date(s.startedAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</span>
                        {s.violationCount>0&&<span className="flex items-center gap-1 text-xs text-rose-600 font-medium"><AlertTriangle size={10}/>{s.violationCount} violations</span>}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      {s.violationCount>0&&<span className={`px-1.5 py-0.5 rounded text-xs font-bold text-white ${s.violationCount>=3?"bg-rose-600":s.violationCount>=2?"bg-orange-500":"bg-yellow-500"}`}>{s.violationCount}</span>}
                    </div>
                  </div>
                </button>
              ))}
              {activeSessions.length===0&&(
                <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-lg">
                  <Eye size={32} className="mx-auto mb-2 opacity-30"/>
                  <p className="text-sm">No active exam sessions</p>
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
              <AlertTriangle size={16}/>
              {selectedSession ? "Session Violations" : "Select a Session"}
            </h3>
            {selectedSession ? (
              <div className="space-y-2">
                {sessionViolations.length===0?(
                  <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-lg text-sm">No violations for this session</div>
                ):sessionViolations.map(v=>(
                  <div key={v.id} className="bg-card border border-border rounded-lg p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${SEVERITY_BADGE[v.severity]}`}>{v.severity}</span>
                          <span className="text-xs text-foreground">{v.type.replace(/_/g," ")}</span>
                        </div>
                        {v.description&&<p className="text-xs text-muted-foreground">{v.description}</p>}
                        {v.aiConfidence!==undefined&&<p className="text-xs text-muted-foreground mt-0.5">AI confidence: {(v.aiConfidence*100).toFixed(0)}%</p>}
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">{new Date(v.timestamp).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</span>
                    </div>
                  </div>
                ))}
              </div>
            ):(
              <div className="text-center py-8 text-muted-foreground border border-dashed border-border rounded-lg text-sm">
                <User size={32} className="mx-auto mb-2 opacity-30"/>
                Click a session to view its violations
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
