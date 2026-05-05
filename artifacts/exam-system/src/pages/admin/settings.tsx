import { useState } from "react";
import { Layout } from "@/components/layout/sidebar";
import { Shield, Clock, AlertTriangle, Eye, Save } from "lucide-react";

export default function AdminSettings() {
  const [settings, setSettings] = useState({
    maxViolations: 5,
    proctoringStrictness: "medium",
    sessionTimeout: 30,
    autoTerminate: true,
    requireCameraVerification: true,
    enableAIDetection: true,
    violationNotifications: true,
    tabSwitchThreshold: 3,
  });
  const [saved, setSaved] = useState(false);

  const handleSave = () => { setSaved(true); setTimeout(()=>setSaved(false), 2000); };

  return (
    <Layout title="System Configuration & Security">
      <div className="max-w-2xl space-y-6">
        {[
          {
            title: "Proctoring Configuration",
            icon: <Eye size={18} className="text-indigo-600" />,
            fields: [
              { label: "Proctoring Strictness", key: "proctoringStrictness", type: "select", options: [{value:"low",label:"Low"},{value:"medium",label:"Medium"},{value:"high",label:"High"}] },
              { label: "Require Camera Verification", key: "requireCameraVerification", type: "toggle" },
              { label: "Enable AI Detection", key: "enableAIDetection", type: "toggle" },
            ],
          },
          {
            title: "Violation Thresholds",
            icon: <AlertTriangle size={18} className="text-rose-600" />,
            fields: [
              { label: "Max Violations Before Termination", key: "maxViolations", type: "number", min: 1, max: 20 },
              { label: "Tab Switch Threshold", key: "tabSwitchThreshold", type: "number", min: 1, max: 10 },
              { label: "Auto-terminate on Threshold", key: "autoTerminate", type: "toggle" },
              { label: "Violation Notifications", key: "violationNotifications", type: "toggle" },
            ],
          },
          {
            title: "Session Management",
            icon: <Clock size={18} className="text-emerald-600" />,
            fields: [
              { label: "Session Timeout (minutes)", key: "sessionTimeout", type: "number", min: 5, max: 240 },
            ],
          },
        ].map((section) => (
          <div key={section.title} className="bg-card border border-border rounded-lg p-5">
            <div className="flex items-center gap-2 mb-5 pb-3 border-b border-border">
              <div className="p-1.5 bg-muted rounded">{section.icon}</div>
              <h3 className="font-semibold text-foreground">{section.title}</h3>
            </div>
            <div className="space-y-4">
              {section.fields.map((field: any) => (
                <div key={field.key} className="flex items-center justify-between gap-4">
                  <label className="text-sm text-foreground flex-1">{field.label}</label>
                  {field.type === "toggle" ? (
                    <button onClick={()=>setSettings(p=>({...p,[field.key]:!p[field.key as keyof typeof p]}))}
                      className={`relative w-10 h-5.5 rounded-full transition-colors ${settings[field.key as keyof typeof settings] ? "bg-primary" : "bg-muted"}`}>
                      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings[field.key as keyof typeof settings] ? "translate-x-5" : "translate-x-0.5"}`} />
                    </button>
                  ) : field.type === "select" ? (
                    <select value={settings[field.key as keyof typeof settings] as string}
                      onChange={e=>setSettings(p=>({...p,[field.key]:e.target.value}))}
                      className="border border-input rounded-lg px-3 py-1.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring w-36">
                      {field.options.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : (
                    <input type="number" value={settings[field.key as keyof typeof settings] as number}
                      onChange={e=>setSettings(p=>({...p,[field.key]:parseInt(e.target.value)||0}))}
                      min={field.min} max={field.max}
                      className="border border-input rounded-lg px-3 py-1.5 text-sm bg-background w-24 focus:outline-none focus:ring-2 focus:ring-ring" />
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        <button onClick={handleSave} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-colors ${saved ? "bg-emerald-600 text-white" : "bg-primary text-primary-foreground hover:opacity-90"}`}>
          <Save size={15} /> {saved ? "Saved!" : "Save Configuration"}
        </button>
      </div>
    </Layout>
  );
}
