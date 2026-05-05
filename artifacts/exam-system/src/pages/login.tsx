import { useState } from "react";
import { useLocation } from "wouter";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Shield, Eye, EyeOff, Lock, Mail } from "lucide-react";

export default function LoginPage() {
  const [, navigate] = useLocation();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const loginMutation = useLogin({
    mutation: {
      onSuccess: (data) => {
        login(data.user, data.token);
        const role = data.user.role;
        if (role === "admin") navigate("/admin/dashboard");
        else if (role === "teacher") navigate("/teacher/dashboard");
        else navigate("/student/dashboard");
      },
      onError: () => setError("Invalid email or password. Please try again."),
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    loginMutation.mutate({ data: { email, password } });
  };

  const fillCredentials = (e: string, p: string) => { setEmail(e); setPassword(p); setError(""); };

  return (
    <div className="min-h-screen bg-background flex">
      <div className="hidden lg:flex lg:w-1/2 bg-primary flex-col justify-between p-12">
        <div>
          <div className="flex items-center gap-3 mb-12">
            <Shield size={32} className="text-white" />
            <span className="text-white font-bold text-2xl tracking-tight">SecureExam</span>
          </div>
          <h2 className="text-4xl font-bold text-white leading-tight mb-4">
            Secure Online<br />Examination Platform
          </h2>
          <p className="text-blue-200 text-lg leading-relaxed">
            AI-powered proctoring, real-time monitoring, and comprehensive analytics for academic integrity.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: "Proctored Exams", value: "AI-Powered" },
            { label: "Violation Detection", value: "Real-time" },
            { label: "Analytics", value: "Descriptive" },
            { label: "Assessment", value: "Enhanced" },
          ].map((f) => (
            <div key={f.label} className="bg-white/10 rounded-lg p-4">
              <p className="text-blue-200 text-xs uppercase tracking-wide mb-1">{f.label}</p>
              <p className="text-white font-semibold">{f.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <Shield size={24} className="text-primary" />
            <span className="font-bold text-xl text-foreground">SecureExam</span>
          </div>
          <h3 className="text-2xl font-bold text-foreground mb-1">Sign in to your account</h3>
          <p className="text-muted-foreground mb-8">Enter your credentials to access the platform</p>

          {error && (
            <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg p-3 mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Email address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="email" value={email} onChange={(e) => setEmail(e.target.value)} required
                  placeholder="you@institution.edu"
                  className="w-full pl-9 pr-4 py-2.5 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required
                  placeholder="••••••••"
                  className="w-full pl-9 pr-10 py-2.5 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button
              type="submit" disabled={loginMutation.isPending}
              className="w-full bg-primary text-primary-foreground py-2.5 rounded-lg font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {loginMutation.isPending ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="mt-8">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-3">Demo Credentials</p>
            <div className="space-y-2">
              {[
                { role: "Administrator", email: "admin@exam.edu", pass: "admin123", color: "bg-rose-50 border-rose-200 hover:bg-rose-100" },
                { role: "Teacher", email: "teacher@exam.edu", pass: "teacher123", color: "bg-indigo-50 border-indigo-200 hover:bg-indigo-100" },
                { role: "Student", email: "student@exam.edu", pass: "student123", color: "bg-emerald-50 border-emerald-200 hover:bg-emerald-100" },
              ].map((c) => (
                <button key={c.role} onClick={() => fillCredentials(c.email, c.pass)}
                  className={`w-full flex items-center justify-between px-3 py-2 border rounded-lg text-sm transition-colors ${c.color}`}>
                  <span className="font-medium text-foreground">{c.role}</span>
                  <span className="text-muted-foreground font-mono text-xs">{c.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
