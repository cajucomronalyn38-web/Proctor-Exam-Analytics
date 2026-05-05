import { useState } from "react";
import { useRoute } from "wouter";
import { Layout } from "@/components/layout/sidebar";
import { useGetExam, useAddQuestionToExam, useUpdateQuestion, useDeleteQuestion, useUpdateExam, getGetExamQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Edit2, X, ChevronLeft, Shield } from "lucide-react";
import { Link } from "wouter";

const STATUS_BADGE: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700", scheduled: "bg-blue-100 text-blue-700",
  active: "bg-emerald-100 text-emerald-700", completed: "bg-purple-100 text-purple-700", cancelled: "bg-red-100 text-red-700",
};

export default function TeacherExamDetail() {
  const [, params] = useRoute("/teacher/exams/:id");
  const id = Number(params?.id);
  const qc = useQueryClient();
  const { data: exam } = useGetExam(id, { query: { queryKey: getGetExamQueryKey(id), enabled: !!id } });
  const [showModal, setShowModal] = useState(false);
  const [editQ, setEditQ] = useState<any>(null);
  const [form, setForm] = useState({ text:"", type:"multiple_choice" as any, options:["","","",""], correctAnswer:"", points:2, orderIndex:0 });

  const addMutation = useAddQuestionToExam({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getGetExamQueryKey(id) }); setShowModal(false); } } });
  const updateMutation = useUpdateQuestion({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getGetExamQueryKey(id) }); setShowModal(false); } } });
  const deleteMutation = useDeleteQuestion({ mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getGetExamQueryKey(id) }) } });
  const updateExamMutation = useUpdateExam({ mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getGetExamQueryKey(id) }) } });

  const openAdd = () => { setEditQ(null); setForm({ text:"", type:"multiple_choice", options:["","","",""], correctAnswer:"", points:2, orderIndex:(exam?.questions?.length??0) }); setShowModal(true); };
  const openEdit = (q: any) => { setEditQ(q); setForm({ text:q.text, type:q.type, options:Array.isArray(q.options)?q.options:["","","",""], correctAnswer:q.correctAnswer??"", points:q.points, orderIndex:q.orderIndex??0 }); setShowModal(true); };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = { ...form, options: form.type==="multiple_choice"||form.type==="true_false" ? form.options.filter(Boolean) : undefined };
    if (editQ) updateMutation.mutate({ id: editQ.id, data });
    else addMutation.mutate({ id, data });
  };

  return (
    <Layout title={exam?.title ?? "Exam Detail"}>
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <Link href="/teacher/exams"><a className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"><ChevronLeft size={16}/>Back to Exams</a></Link>
        </div>

        {exam && (
          <div className="bg-card border border-border rounded-lg p-5">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-lg font-bold text-foreground">{exam.title}</h2>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${STATUS_BADGE[exam.status]}`}>{exam.status}</span>
                </div>
                <p className="text-sm text-muted-foreground">{exam.subject} · {exam.durationMinutes} min · {exam.questionCount??0} questions · {exam.totalPoints??0} total points</p>
                {exam.description && <p className="text-sm text-muted-foreground mt-1">{exam.description}</p>}
              </div>
              <div className="flex gap-2">
                {exam.status==="draft"&&<button onClick={()=>updateExamMutation.mutate({id,data:{status:"active"}})} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:opacity-90">Set Active</button>}
                {exam.status==="active"&&<button onClick={()=>updateExamMutation.mutate({id,data:{status:"completed"}})} className="px-3 py-1.5 bg-purple-600 text-white rounded-lg text-sm font-medium hover:opacity-90">Complete</button>}
                {exam.status==="draft"&&<button onClick={()=>updateExamMutation.mutate({id,data:{status:"scheduled"}})} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:opacity-90">Schedule</button>}
              </div>
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-foreground">Questions ({exam?.questions?.length??0})</h3>
            <button onClick={openAdd} className="flex items-center gap-1.5 bg-primary text-primary-foreground px-3 py-1.5 rounded-lg text-sm font-medium hover:opacity-90"><Plus size={14}/>Add Question</button>
          </div>
          <div className="space-y-2">
            {(exam?.questions??[]).map((q,i)=>(
              <div key={q.id} className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <span className="text-xs font-bold text-muted-foreground bg-muted px-2 py-1 rounded mt-0.5 shrink-0">Q{i+1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{q.text}</p>
                    <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                      <span className="text-xs text-muted-foreground capitalize">{q.type.replace(/_/g," ")}</span>
                      <span className="text-xs text-indigo-600 font-medium">{q.points} pt{q.points!==1?"s":""}</span>
                      {q.correctAnswer&&<span className="text-xs text-emerald-600">Answer: {q.correctAnswer}</span>}
                    </div>
                    {Array.isArray(q.options)&&q.options.length>0&&(
                      <div className="flex flex-wrap gap-1.5 mt-2">{q.options.map((o,oi)=><span key={oi} className={`text-xs px-2 py-0.5 rounded border ${o===q.correctAnswer?"bg-emerald-50 border-emerald-200 text-emerald-700":"bg-muted border-border text-muted-foreground"}`}>{o}</span>)}</div>
                    )}
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={()=>openEdit(q)} className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded"><Edit2 size={13}/></button>
                    <button onClick={()=>deleteMutation.mutate({id:q.id})} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded"><Trash2 size={13}/></button>
                  </div>
                </div>
              </div>
            ))}
            {(exam?.questions?.length??0)===0&&<div className="text-center py-8 text-muted-foreground text-sm border border-dashed border-border rounded-lg">No questions yet. Add your first question.</div>}
          </div>
        </div>
      </div>

      {showModal&&(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card">
              <h3 className="font-semibold text-foreground">{editQ?"Edit Question":"Add Question"}</h3>
              <button onClick={()=>setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X size={18}/></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div><label className="block text-sm font-medium text-foreground mb-1">Question Text</label>
                <textarea value={form.text} onChange={e=>setForm(p=>({...p,text:e.target.value}))} required rows={3} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none"/></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-sm font-medium text-foreground mb-1">Type</label>
                  <select value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value as any}))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring">
                    <option value="multiple_choice">Multiple Choice</option><option value="true_false">True/False</option>
                    <option value="short_answer">Short Answer</option><option value="essay">Essay</option>
                  </select></div>
                <div><label className="block text-sm font-medium text-foreground mb-1">Points</label>
                  <input type="number" value={form.points} onChange={e=>setForm(p=>({...p,points:Number(e.target.value)}))} min={1} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"/></div>
              </div>
              {(form.type==="multiple_choice")&&(
                <div><label className="block text-sm font-medium text-foreground mb-1">Answer Options</label>
                  <div className="space-y-1.5">{form.options.map((o,i)=>(
                    <input key={i} value={o} onChange={e=>{const opts=[...form.options];opts[i]=e.target.value;setForm(p=>({...p,options:opts}));}} placeholder={`Option ${i+1}`} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"/>
                  ))}</div></div>
              )}
              {form.type==="true_false"&&(<div><label className="block text-sm font-medium text-foreground mb-1">Correct Answer</label>
                <select value={form.correctAnswer} onChange={e=>setForm(p=>({...p,correctAnswer:e.target.value}))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring">
                  <option value="">Select...</option><option value="True">True</option><option value="False">False</option>
                </select></div>)}
              {(form.type==="multiple_choice"||form.type==="short_answer")&&(
                <div><label className="block text-sm font-medium text-foreground mb-1">Correct Answer</label>
                  <input value={form.correctAnswer} onChange={e=>setForm(p=>({...p,correctAnswer:e.target.value}))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring"/></div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={()=>setShowModal(false)} className="flex-1 border border-border text-foreground py-2 rounded-lg text-sm hover:bg-muted">Cancel</button>
                <button type="submit" className="flex-1 bg-primary text-primary-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90">{editQ?"Update":"Add"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
