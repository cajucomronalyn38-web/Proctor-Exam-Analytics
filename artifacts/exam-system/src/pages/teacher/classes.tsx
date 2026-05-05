import { useState } from "react";
import { Layout } from "@/components/layout/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useListClasses, useCreateClass, useGetClass, getListClassesQueryKey, getGetClassQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { GraduationCap, Users, X, Plus, ChevronRight } from "lucide-react";

export default function TeacherClasses() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const params = user ? { teacherId: user.id } : {};
  const { data: classes = [] } = useListClasses(params, { query: { queryKey: getListClassesQueryKey(params) } });
  const [showModal, setShowModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", subject: "", description: "", academicYear: new Date().getFullYear().toString(), semester: "1" });

  const { data: classDetail } = useGetClass(selectedClass!, { query: { queryKey: getGetClassQueryKey(selectedClass!), enabled: !!selectedClass } });
  const createMutation = useCreateClass({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: ["listClasses"] }); setShowModal(false); } } });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ data: { ...form, teacherId: user!.id, academicYear: Number(form.academicYear), semester: Number(form.semester) } });
  };

  return (
    <Layout title="Class Roster">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">My Classes ({classes.length})</h3>
            <button onClick={() => setShowModal(true)} className="flex items-center gap-1.5 bg-primary text-primary-foreground px-3 py-1.5 rounded-lg text-sm font-medium hover:opacity-90">
              <Plus size={14} />New Class
            </button>
          </div>
          <div className="space-y-2">
            {classes.map(c => (
              <button key={c.id} onClick={() => setSelectedClass(c.id === selectedClass ? null : c.id)}
                className={`w-full text-left bg-card border rounded-lg p-4 transition-all ${c.id === selectedClass ? "border-primary shadow" : "border-border hover:border-muted-foreground"}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-foreground">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.subject} · {c.academicYear} · Sem {c.semester}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1"><Users size={10}/>{c.studentCount ?? 0} students</p>
                  </div>
                  <ChevronRight size={16} className={`text-muted-foreground transition-transform ${c.id === selectedClass ? "rotate-90" : ""}`} />
                </div>
              </button>
            ))}
            {classes.length === 0 && (
              <div className="text-center py-10 text-muted-foreground">
                <GraduationCap size={36} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No classes yet. Create your first class.</p>
              </div>
            )}
          </div>
        </div>

        <div>
          {selectedClass && classDetail ? (
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">{classDetail.name} — Students</h3>
              <div className="space-y-2">
                {(classDetail.students ?? []).map((s: any) => (
                  <div key={s.id} className="bg-card border border-border rounded-lg p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-sm font-bold shrink-0">
                      {s.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.email}</p>
                    </div>
                  </div>
                ))}
                {(classDetail.students?.length ?? 0) === 0 && (
                  <div className="text-center py-8 text-muted-foreground text-sm border border-dashed border-border rounded-lg">No students enrolled</div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg">
              <Users size={36} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">Select a class to view students</p>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h3 className="font-semibold text-foreground">Create Class</h3>
              <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div><label className="block text-sm font-medium text-foreground mb-1">Class Name</label>
                <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring" /></div>
              <div><label className="block text-sm font-medium text-foreground mb-1">Subject</label>
                <input value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} required className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium text-foreground mb-1">Academic Year</label>
                  <input value={form.academicYear} onChange={e => setForm(p => ({ ...p, academicYear: e.target.value }))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring" /></div>
                <div><label className="block text-sm font-medium text-foreground mb-1">Semester</label>
                  <select value={form.semester} onChange={e => setForm(p => ({ ...p, semester: e.target.value }))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring">
                    <option value="1">1</option><option value="2">2</option><option value="3">3</option>
                  </select></div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 border border-border text-foreground py-2 rounded-lg text-sm hover:bg-muted">Cancel</button>
                <button type="submit" disabled={createMutation.isPending} className="flex-1 bg-primary text-primary-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-60">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
