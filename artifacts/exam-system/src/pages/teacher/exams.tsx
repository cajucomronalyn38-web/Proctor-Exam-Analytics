import { useState } from "react";
import { Layout } from "@/components/layout/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useListExams, useCreateExam, useDeleteExam, useUpdateExam, useListClasses, getListExamsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, Trash2, Edit2, X, FileText, Clock, Shield } from "lucide-react";

const STATUS_BADGE: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700", scheduled: "bg-blue-100 text-blue-700",
  active: "bg-emerald-100 text-emerald-700", completed: "bg-purple-100 text-purple-700", cancelled: "bg-red-100 text-red-700",
};

export default function TeacherExams() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const params = user ? { teacherId: user.id } : {};
  const { data: exams = [] } = useListExams(params, { query: { queryKey: getListExamsQueryKey(params) } });
  const { data: classes = [] } = useListClasses(user ? { teacherId: user.id } : {});
  const [showModal, setShowModal] = useState(false);
  const [editExam, setEditExam] = useState<any>(null);
  const [form, setForm] = useState({ title:"", subject:"", classId:"", durationMinutes:60, description:"", startTime:"", endTime:"", passingScore:60, proctored:true, status:"draft" });

  const createMutation = useCreateExam({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: ["listExams"] }); setShowModal(false); } } });
  const updateMutation = useUpdateExam({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: ["listExams"] }); setShowModal(false); setEditExam(null); } } });
  const deleteMutation = useDeleteExam({ mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: ["listExams"] }) } });

  const openEdit = (e: any) => {
    setEditExam(e);
    setForm({ title:e.title, subject:e.subject, classId:e.classId??"", durationMinutes:e.durationMinutes, description:e.description??"", startTime:e.startTime?e.startTime.slice(0,16):"", endTime:e.endTime?e.endTime.slice(0,16):"", passingScore:e.passingScore??60, proctored:e.proctored??true, status:e.status });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data: any = { ...form, teacherId: user?.id, durationMinutes: Number(form.durationMinutes), passingScore: Number(form.passingScore), classId: form.classId ? Number(form.classId) : undefined };
    if (!form.startTime) delete data.startTime;
    if (!form.endTime) delete data.endTime;
    if (editExam) updateMutation.mutate({ id: editExam.id, data });
    else createMutation.mutate({ data });
  };

  return (
    <Layout title="Exam Management">
      <div className="space-y-4">
        <div className="flex justify-end">
          <button onClick={()=>{setEditExam(null);setForm({title:"",subject:"",classId:"",durationMinutes:60,description:"",startTime:"",endTime:"",passingScore:60,proctored:true,status:"draft"});setShowModal(true);}}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
            <Plus size={15}/> Create Exam
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {exams.map(e=>(
            <div key={e.id} className="bg-card border border-border rounded-lg p-4 flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Link href={`/teacher/exams/${e.id}`}><a className="font-semibold text-foreground hover:text-primary transition-colors">{e.title}</a></Link>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${STATUS_BADGE[e.status]}`}>{e.status}</span>
                  {e.proctored&&<span className="flex items-center gap-1 text-xs text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded"><Shield size={10}/>Proctored</span>}
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span>{e.subject}</span>
                  <span className="flex items-center gap-1"><FileText size={11}/>{e.questionCount??0} questions</span>
                  <span className="flex items-center gap-1"><Clock size={11}/>{e.durationMinutes} min</span>
                  {e.startTime&&<span>{new Date(e.startTime).toLocaleString()}</span>}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <Link href={`/teacher/exams/${e.id}`}><a className="px-3 py-1.5 text-xs border border-border rounded-lg hover:bg-muted transition-colors text-foreground">Manage</a></Link>
                <button onClick={()=>openEdit(e)} className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded transition-colors"><Edit2 size={14}/></button>
                <button onClick={()=>deleteMutation.mutate({id:e.id})} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-colors"><Trash2 size={14}/></button>
              </div>
            </div>
          ))}
          {exams.length===0&&<div className="text-center py-12 text-muted-foreground"><FileText size={40} className="mx-auto mb-3 opacity-30"/><p>No exams yet. Create your first exam.</p></div>}
        </div>
      </div>

      {showModal&&(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card">
              <h3 className="font-semibold text-foreground">{editExam?"Edit Exam":"Create Exam"}</h3>
              <button onClick={()=>setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X size={18}/></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div><label className="block text-sm font-medium text-foreground mb-1">Title</label><input value={form.title} onChange={e=>setForm(p=>({...p,title:e.target.value}))} required className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"/></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium text-foreground mb-1">Subject</label><input value={form.subject} onChange={e=>setForm(p=>({...p,subject:e.target.value}))} required className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"/></div>
                <div><label className="block text-sm font-medium text-foreground mb-1">Class</label>
                  <select value={form.classId} onChange={e=>setForm(p=>({...p,classId:e.target.value}))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring">
                    <option value="">No class</option>{classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                  </select></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium text-foreground mb-1">Duration (min)</label><input type="number" value={form.durationMinutes} onChange={e=>setForm(p=>({...p,durationMinutes:Number(e.target.value)}))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"/></div>
                <div><label className="block text-sm font-medium text-foreground mb-1">Passing Score (%)</label><input type="number" value={form.passingScore} onChange={e=>setForm(p=>({...p,passingScore:Number(e.target.value)}))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"/></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium text-foreground mb-1">Start Time</label><input type="datetime-local" value={form.startTime} onChange={e=>setForm(p=>({...p,startTime:e.target.value}))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"/></div>
                <div><label className="block text-sm font-medium text-foreground mb-1">End Time</label><input type="datetime-local" value={form.endTime} onChange={e=>setForm(p=>({...p,endTime:e.target.value}))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"/></div>
              </div>
              {editExam&&<div><label className="block text-sm font-medium text-foreground mb-1">Status</label>
                <select value={form.status} onChange={e=>setForm(p=>({...p,status:e.target.value}))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring">
                  {["draft","scheduled","active","completed","cancelled"].map(s=><option key={s} value={s} className="capitalize">{s}</option>)}
                </select></div>}
              <div className="flex items-center gap-2"><input type="checkbox" id="proctored" checked={form.proctored} onChange={e=>setForm(p=>({...p,proctored:e.target.checked}))} className="rounded"/><label htmlFor="proctored" className="text-sm text-foreground">Enable proctoring</label></div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={()=>setShowModal(false)} className="flex-1 border border-border text-foreground py-2 rounded-lg text-sm hover:bg-muted transition-colors">Cancel</button>
                <button type="submit" disabled={createMutation.isPending||updateMutation.isPending} className="flex-1 bg-primary text-primary-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-60">{editExam?"Update":"Create"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
