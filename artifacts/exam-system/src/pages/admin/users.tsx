import { useState } from "react";
import { Layout } from "@/components/layout/sidebar";
import { useListUsers, useCreateUser, useUpdateUser, useDeleteUser, getListUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Edit2, Trash2, X } from "lucide-react";

const ROLE_BADGE: Record<string, string> = {
  admin: "bg-rose-100 text-rose-700 border-rose-200",
  teacher: "bg-indigo-100 text-indigo-700 border-indigo-200",
  student: "bg-emerald-100 text-emerald-700 border-emerald-200",
};

export default function AdminUsers() {
  const [role, setRole] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student" as "admin"|"teacher"|"student" });
  const qc = useQueryClient();

  const { data: users = [] } = useListUsers(role ? { role: role as any } : {}, { query: { queryKey: getListUsersQueryKey(role ? { role: role as any } : {}) } });
  const filtered = users.filter(u => !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));

  const createMutation = useCreateUser({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: ["listUsers"] }); setShowModal(false); setForm({ name:"",email:"",password:"",role:"student" }); } } });
  const updateMutation = useUpdateUser({ mutation: { onSuccess: () => { qc.invalidateQueries({ queryKey: ["listUsers"] }); setShowModal(false); setEditUser(null); } } });
  const deleteMutation = useDeleteUser({ mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: ["listUsers"] }) } });

  const openEdit = (u: any) => { setEditUser(u); setForm({ name: u.name, email: u.email, password: "", role: u.role }); setShowModal(true); };
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editUser) updateMutation.mutate({ id: editUser.id, data: { name: form.name, email: form.email, role: form.role } });
    else createMutation.mutate({ data: form });
  };

  return (
    <Layout title="User Account Management">
      <div className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search users..." className="w-full pl-9 pr-3 py-2 border border-input rounded-lg text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring" />
          </div>
          <select value={role??""} onChange={e=>setRole(e.target.value||undefined)} className="border border-input rounded-lg text-sm px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring">
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="teacher">Teacher</option>
            <option value="student">Student</option>
          </select>
          <button onClick={()=>{setEditUser(null);setForm({name:"",email:"",password:"",role:"student"});setShowModal(true);}} className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
            <Plus size={15} /> New User
          </button>
        </div>

        <div className="bg-card border border-border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/30">
              <tr>{["Name","Email","Role","Status","Created","Actions"].map(h=><th key={h} className="text-left px-4 py-3 font-medium text-muted-foreground text-xs uppercase tracking-wide">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(u=>(
                <tr key={u.id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-4 py-3"><div className="flex items-center gap-2"><div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">{u.name.charAt(0)}</div><span className="font-medium text-foreground">{u.name}</span></div></td>
                  <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded border text-xs font-medium capitalize ${ROLE_BADGE[u.role]}`}>{u.role}</span></td>
                  <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded text-xs font-medium ${u.isActive?"bg-emerald-100 text-emerald-700":"bg-muted text-muted-foreground"}`}>{u.isActive?"Active":"Inactive"}</span></td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3"><div className="flex items-center gap-1">
                    <button onClick={()=>openEdit(u)} className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded transition-colors"><Edit2 size={14}/></button>
                    <button onClick={()=>deleteMutation.mutate({id:u.id})} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-colors"><Trash2 size={14}/></button>
                  </div></td>
                </tr>
              ))}
              {filtered.length===0&&<tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No users found</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal&&(
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-xl w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between p-5 border-b border-border">
              <h3 className="font-semibold text-foreground">{editUser?"Edit User":"Create User"}</h3>
              <button onClick={()=>setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X size={18}/></button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {(["name","email"] as const).map(f=>(
                <div key={f}><label className="block text-sm font-medium text-foreground mb-1 capitalize">{f}</label>
                <input type={f==="email"?"email":"text"} value={form[f]} onChange={e=>setForm(p=>({...p,[f]:e.target.value}))} required className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring" /></div>
              ))}
              {!editUser&&<div><label className="block text-sm font-medium text-foreground mb-1">Password</label>
                <input type="password" value={form.password} onChange={e=>setForm(p=>({...p,password:e.target.value}))} required className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring" /></div>}
              <div><label className="block text-sm font-medium text-foreground mb-1">Role</label>
                <select value={form.role} onChange={e=>setForm(p=>({...p,role:e.target.value as any}))} className="w-full border border-input rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring">
                  <option value="student">Student</option><option value="teacher">Teacher</option><option value="admin">Admin</option>
                </select></div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={()=>setShowModal(false)} className="flex-1 border border-border text-foreground py-2 rounded-lg text-sm hover:bg-muted transition-colors">Cancel</button>
                <button type="submit" disabled={createMutation.isPending||updateMutation.isPending} className="flex-1 bg-primary text-primary-foreground py-2 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-60 transition-opacity">{editUser?"Update":"Create"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
