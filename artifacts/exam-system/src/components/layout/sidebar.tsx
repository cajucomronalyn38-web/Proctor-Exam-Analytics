import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useLogout } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import {
  LayoutDashboard, Users, AlertTriangle, BarChart3, Settings,
  BookOpen, FileText, Eye, CheckSquare, GraduationCap,
  ClipboardList, Database, User, LogOut, Shield,
} from "lucide-react";

interface NavItem { href: string; label: string; icon: React.ReactNode; }

const adminNav: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
  { href: "/admin/users", label: "User Accounts", icon: <Users size={18} /> },
  { href: "/admin/violations", label: "Violation Logs", icon: <AlertTriangle size={18} /> },
  { href: "/admin/analytics", label: "Analytics", icon: <BarChart3 size={18} /> },
  { href: "/admin/settings", label: "System Config", icon: <Settings size={18} /> },
];

const teacherNav: NavItem[] = [
  { href: "/teacher/dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
  { href: "/teacher/exams", label: "Exams", icon: <FileText size={18} /> },
  { href: "/teacher/question-banks", label: "Question Banks", icon: <Database size={18} /> },
  { href: "/teacher/proctoring", label: "Live Proctoring", icon: <Eye size={18} /> },
  { href: "/teacher/grading", label: "Grading", icon: <CheckSquare size={18} /> },
  { href: "/teacher/classes", label: "Class Roster", icon: <GraduationCap size={18} /> },
];

const studentNav: NavItem[] = [
  { href: "/student/dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
  { href: "/student/exams", label: "My Exams", icon: <ClipboardList size={18} /> },
  { href: "/student/profile", label: "Profile", icon: <User size={18} /> },
];

const roleNav = { admin: adminNav, teacher: teacherNav, student: studentNav };
const roleLabel = { admin: "Administrator", teacher: "Educator", student: "Student" };
const roleBg = { admin: "bg-rose-600", teacher: "bg-indigo-600", student: "bg-emerald-600" };

export function Sidebar() {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const { toast } = useToast();
  const logoutMutation = useLogout({
    mutation: {
      onSuccess: () => { logout(); },
      onError: () => { logout(); },
    },
  });

  if (!user) return null;

  const nav = roleNav[user.role] ?? [];
  const label = roleLabel[user.role] ?? user.role;
  const bgClass = roleBg[user.role] ?? "bg-blue-600";

  return (
    <aside className="w-60 shrink-0 flex flex-col border-r border-border bg-sidebar h-screen sticky top-0 overflow-y-auto">
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2 mb-1">
          <Shield size={20} className="text-primary" />
          <span className="font-bold text-sm tracking-wide text-foreground">SecureExam</span>
        </div>
        <span className="text-xs text-muted-foreground">Online Examination Platform</span>
      </div>
      <div className="p-3 border-b border-border">
        <div className="flex items-center gap-3">
          <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0", bgClass)}>
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate text-foreground">{user.name}</p>
            <span className={cn("text-xs px-1.5 py-0.5 rounded font-medium text-white", bgClass)}>{label}</span>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-2 space-y-0.5">
        {nav.map((item) => (
          <Link key={item.href} href={item.href}>
            <a className={cn(
              "flex items-center gap-3 px-3 py-2 rounded text-sm transition-colors",
              location === item.href || location.startsWith(item.href + "/")
                ? "bg-primary text-primary-foreground font-medium"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}>
              {item.icon}
              {item.label}
            </a>
          </Link>
        ))}
      </nav>
      <div className="p-2 border-t border-border">
        <button
          onClick={() => logoutMutation.mutate(undefined)}
          className="flex items-center gap-3 px-3 py-2 rounded text-sm w-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}

export function Layout({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        {title && (
          <div className="border-b border-border px-6 py-4 bg-card">
            <h1 className="text-xl font-semibold text-foreground">{title}</h1>
          </div>
        )}
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
