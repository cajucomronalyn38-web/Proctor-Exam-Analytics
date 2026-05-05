import { useState } from "react";
import { Layout } from "@/components/layout/sidebar";
import { useListViolations, getListViolationsQueryKey } from "@workspace/api-client-react";
import { AlertTriangle, Filter } from "lucide-react";

const SEVERITY_BADGE: Record<string, string> = {
  critical: "bg-red-100 text-red-700 border border-red-200",
  high: "bg-orange-100 text-orange-700 border border-orange-200",
  medium: "bg-yellow-100 text-yellow-700 border border-yellow-200",
  low: "bg-blue-100 text-blue-700 border border-blue-200",
};

const TYPE_LABELS: Record<string, string> = {
  tab_switch: "Tab Switch", face_not_detected: "Face Not Detected", multiple_faces: "Multiple Faces",
  looking_away: "Looking Away", phone_detected: "Phone Detected", suspicious_noise: "Suspicious Noise",
  copy_paste: "Copy/Paste", keyboard_shortcut: "Keyboard Shortcut", screen_share_attempt: "Screen Share",
  window_blur: "Window Blur",
};

export default function AdminViolations() {
  const [severity, setSeverity] = useState<string | undefined>(undefined);
  const [type, setType] = useState<string | undefined>(undefined);

  const params: any = {};
  if (severity) params.severity = severity;

  const { data: violations = [] } = useListViolations(params, { query: { queryKey: getListViolationsQueryKey(params) } });
  const filtered = violations.filter(v => !type || v.type === type);

  return (
    <Layout title="Global Violation Logs">
      <div className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-muted-foreground"><Filter size={15} /><span className="text-sm">Filter:</span></div>
          <select value={severity??""} onChange={e=>setSeverity(e.target.value||undefined)} className="border border-input rounded-lg text-sm px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="">All Severities</option>
            <option value="critical">Critical</option><option value="high">High</option>
            <option value="medium">Medium</option><option value="low">Low</option>
          </select>
          <select value={type??""} onChange={e=>setType(e.target.value||undefined)} className="border border-input rounded-lg text-sm px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="">All Types</option>
            {Object.entries(TYPE_LABELS).map(([k,v])=><option key={k} value={k}>{v}</option>)}
          </select>
          <span className="ml-auto text-sm text-muted-foreground">{filtered.length} violations</span>
        </div>

        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/30">
              <tr>{["Student","Exam","Type","Severity","AI Confidence","Timestamp"].map(h=><th key={h} className="text-left px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(v=>(
                <tr key={v.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3"><span className="font-medium text-foreground">{v.studentName ?? `Student #${v.studentId}`}</span></td>
                  <td className="px-4 py-3 text-muted-foreground">{v.examTitle ?? `Exam #${v.examId}`}</td>
                  <td className="px-4 py-3"><span className="flex items-center gap-1.5"><AlertTriangle size={13} className="text-muted-foreground" />{TYPE_LABELS[v.type]??v.type}</span></td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${SEVERITY_BADGE[v.severity]}`}>{v.severity}</span></td>
                  <td className="px-4 py-3 text-muted-foreground">{v.aiConfidence!==undefined?`${(v.aiConfidence*100).toFixed(0)}%`:"—"}</td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{new Date(v.timestamp).toLocaleString()}</td>
                </tr>
              ))}
              {filtered.length===0&&<tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No violations found</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
