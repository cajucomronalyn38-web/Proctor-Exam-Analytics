import { useState } from "react";
import { useRoute, Link } from "wouter";
import { Layout } from "@/components/layout/sidebar";
import { useGetQuestionBank, useAddQuestionToBank, useUpdateQuestion, useDeleteQuestion, getGetQuestionBankQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Edit2, X, ChevronLeft } from "lucide-react";

export default function TeacherQuestionBankDetail() {
  const [, params] = useRoute("/teacher/question-banks/:id");
  const id = Number(params?.id);
  const qc = useQueryClient();
  const { data: bank } = useGetQuestionBank(id, { query: { queryKey: getGetQuestionBankQueryKey(id), enabled: !!id } });
  const [showModal, setShowModal] = useState(false);
  const [editQ, setEditQ] = useState<any>(null);
  const [form, setForm] = useState({ text: "", type: "multiple_choice" as any, options: ["", "", "", ""], correctAnswer: "", points: 2, difficulty: "medium" as any, explanation: "" });

  const createMutation = useAddQuestionToBank({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getGetQuestionBankQueryKey(id) }); setShowModal(false); } } });
  const updateMutation = useUpdateQuestion({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: getGetQuestionBankQueryKey(id) }); setShowModal(false); } } });
  const deleteMutation = useDeleteQuestion({ mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getGetQuestionBankQueryKey(id) }) } });

  const openEdit = (q: any) => {
    setEditQ(q);
    setForm({ text: q.text, type: q.type, options: Array.isArray(q.options) ? q.options : ["","","",""], correctAnswer: q.correctAnswer ?? "", points: q.points, difficulty: q.difficulty ?? "medium", explanation: q.explanation ?? "" });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data = { ...form, bankId: id, options: form.type === "multiple_choice" ? form.options.filter(Boolean) : undefined };
    if (editQ) updateMutation.mutate({ id: editQ.id, data });
    else createMutation.mutate({ id, data });
  };

  const DIFF_BADGE: Record<string, string> = { easy: "bg-green-100 text-green-700", medium: "bg-yellow-100 text-yellow-700", hard: "bg-red-100 text-red-700" };

  return (
    <Layout title={bank?.name ?? "Question Bank"}>
      <div className="space-y-5">
        <Link href="/teacher/question-banks"><a className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft size={16}/>Back to Banks</a></Link>

        {bank && (
          <div className="bg-card border border-border rounded-lg p-4">
            <h2 className="font-bold text-foreground">{bank.name}</h2>
            <p className="text-sm text-muted-foreground">{bank.subject} · {bank.questionCount ?? 0} questions</p>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-foreground">Questions</h3>
            <button onClick={() => { setEditQ(null); setForm({ text:"",type:"multiple_choice",options:["","","",""],correctAnswer:"",points:2,difficulty:"medium",explanation:"" }); setShowModal(true); }}
              className="flex items-center gap-1.5 bg-primary text-primary-foreground px-3 py-1.5 rounded-lg text-sm font-medium hover:opacity-90">
              <Plus size={14} />Add Question
            </button>
          </div>
          <div className="space-y-2">
            {(bank?.questions ?? []).map((q, i) => (
              <div key={q.id} className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <span className="text-xs font-bold text-muted-foreground bg-muted px-2 py-1 rounded mt-0.5 shrink-0">Q{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{q.text}</p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className="text-xs text-muted-foreground capitalize">{q.type.replace(/_/g," ")}</span>
                      <span className="text-xs text-indigo-600 font-medium">{q.points} pts</span>
                      {q.difficulty && <span className={`px-1.5 py-0.5 rounded text-xs font-medium capitalize ${DIFF_BADGE[q.difficulty] ?? ""}`}>{q.difficulty}</span>}
                      {q.correctAnswer && <span className="text-xs text-emerald-600">✓ {q.correctAnswer}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button onClick={() => openEdit(q)} className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded"><Edit2 size={13} /></button>
                    <button onClick={() => deleteMutation.mutate({ id: q.id })} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded"><Trash2 size={13} /></button>
                  </div>
                </div>
              </div>
            ))}
            {(bank?.questions?.length ?? 0) === 0 && <div className="text-center py-8 text-muted-foreground text-sm border border-dashed border-border rounded-lg">No questions yet.</div>}
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-lg shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-border sticky top-0 bg-card">
              <h3 className="font-semibold text-foreground">{editQ ? "Edit Question" : "Add Question"}</h3>
              <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div><label className="block text-sm font-medium text-foreground mb-1">Question Text</label>
                <textarea value={form.text} onChange={e => setForm(p => ({ ...p, text: e.target.value }))} required rows={3} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none" /></div>
              <div className="grid grid-cols-3 gap-3">
                <div><label className="block text-sm font-medium text-foreground mb-1">Type</label>
                  <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value as any }))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring">
                    <option value="multiple_choice">MCQ</option><option value="true_false">T/F</option>
                    <option value="short_answer">Short</option><option value="essay">Essay</option>
                  </select></div>
                <div><label className="block text-sm font-medium text-foreground mb-1">Points</label>
                  <input type="number" value={form.points} onChange={e => setForm(p => ({ ...p, points: Number(e.target.value) }))} min={1} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring" /></div>
                <div><label className="block text-sm font-medium text-foreground mb-1">Difficulty</label>
                  <select value={form.difficulty} onChange={e => setForm(p => ({ ...p, difficulty: e.target.value as any }))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring">
                    <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
                  </select></div>
              </div>
              {form.type === "multiple_choice" && (
                <div><label className="block text-sm font-medium text-foreground mb-1">Options</label>
                  <div className="space-y-1.5">{form.options.map((o, i) => (
                    <input key={i} value={o} onChange={e => { const opts = [...form.options]; opts[i] = e.target.value; setForm(p => ({ ...p, options: opts })); }} placeholder={`Option ${i + 1}`} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring" />
                  ))}</div></div>
              )}
              {form.type !== "essay" && (
                <div><label className="block text-sm font-medium text-foreground mb-1">Correct Answer</label>
                  <input value={form.correctAnswer} onChange={e => setForm(p => ({ ...p, correctAnswer: e.target.value }))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring" /></div>
              )}
              <div><label className="block text-sm font-medium text-foreground mb-1">Explanation (optional)</label>
                <textarea value={form.explanation} onChange={e => setForm(p => ({ ...p, explanation: e.target.value }))} rows={2} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none" /></div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 border border-border text-foreground py-2 rounded-lg text-sm hover:bg-muted">Cancel</button>
                <button type="submit" className="flex-1 bg-primary text-primary-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90">{editQ ? "Update" : "Add"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
