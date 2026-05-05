import { useState } from "react";
import { Layout } from "@/components/layout/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { useListQuestionBanks, useCreateQuestionBank, useDeleteQuestionBank, getListQuestionBanksQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, Trash2, Database, X, ChevronRight } from "lucide-react";

export default function TeacherQuestionBanks() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const params = user ? { teacherId: user.id } : {};
  const { data: banks = [] } = useListQuestionBanks(params, { query: { queryKey: getListQuestionBanksQueryKey(params) } });
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: "", subject: "", description: "" });

  const createMutation = useCreateQuestionBank({
    mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: ["listQuestionBanks"] }); setShowModal(false); setForm({ name:"",subject:"",description:"" }); } }
  });
  const deleteMutation = useDeleteQuestionBank({ mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: ["listQuestionBanks"] }) } });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ data: { ...form, teacherId: user!.id } });
  };

  return (
    <Layout title="Question Banks">
      <div className="space-y-4">
        <div className="flex justify-end">
          <button onClick={() => { setForm({ name:"",subject:"",description:"" }); setShowModal(true); }}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90">
            <Plus size={15} /> New Bank
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {banks.map(b => (
            <div key={b.id} className="bg-card border border-border rounded-lg p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between">
                <div className="p-2 bg-indigo-50 rounded-lg"><Database size={18} className="text-indigo-600" /></div>
                <button onClick={() => deleteMutation.mutate({ id: b.id })} className="p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
              <div>
                <h3 className="font-semibold text-foreground">{b.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{b.subject}</p>
                {b.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{b.description}</p>}
              </div>
              <div className="flex items-center justify-between mt-auto pt-2 border-t border-border">
                <span className="text-xs text-muted-foreground">{b.questionCount ?? 0} questions</span>
                <Link href={`/teacher/question-banks/${b.id}`}>
                  <a className="flex items-center gap-1 text-xs text-primary hover:underline">Manage <ChevronRight size={12} /></a>
                </Link>
              </div>
            </div>
          ))}
          {banks.length === 0 && (
            <div className="col-span-full text-center py-12 text-muted-foreground">
              <Database size={40} className="mx-auto mb-3 opacity-30" />
              <p>No question banks yet. Create your first bank.</p>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h3 className="font-semibold text-foreground">Create Question Bank</h3>
              <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Bank Name</label>
                <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required
                  className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Subject</label>
                <input value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} required
                  className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Description (optional)</label>
                <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={3}
                  className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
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
