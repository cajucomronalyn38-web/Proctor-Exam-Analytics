import { useState } from "react";
import { useLocation } from "wouter";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Shield, Eye, EyeOff, Lock, Mail, User, ChevronRight } from "lucide-react";

type Tab = "login" | "signup";
type SignupRole = "student" | "teacher";

export default function LoginPage() {
  const [, navigate] = useLocation();
  const { login } = useAuth();
  const [tab, setTab] = useState<Tab>("login");

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Signup state
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirm, setSignupConfirm] = useState("");
  const [signupRole, setSignupRole] = useState<SignupRole>("student");
  const [showSignupPw, setShowSignupPw] = useState(false);
  const [signupError, setSignupError] = useState("");
  const [signupPending, setSignupPending] = useState(false);

  const loginMutation = useLogin({
    mutation: {
      onSuccess: (data) => {
        login(data.user, data.token);
        const role = data.user.role;
        if (role === "admin") navigate("/admin/dashboard");
        else if (role === "teacher") navigate("/teacher/dashboard");
        else navigate("/student/dashboard");
      },
      onError: () => setLoginError("Invalid email or password. Please try again."),
    },
  });

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    loginMutation.mutate({ data: { email: loginEmail, password: loginPassword } });
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError("");

    if (signupPassword !== signupConfirm) {
      setSignupError("Passwords do not match.");
      return;
    }
    if (signupPassword.length < 6) {
      setSignupError("Password must be at least 6 characters.");
      return;
    }

    setSignupPending(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: signupName, email: signupEmail, password: signupPassword, role: signupRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSignupError(data.error ?? "Registration failed. Please try again.");
        return;
      }
      login(data.user, data.token);
      if (data.user.role === "teacher") navigate("/teacher/dashboard");
      else navigate("/student/dashboard");
    } catch {
      setSignupError("Network error. Please try again.");
    } finally {
      setSignupPending(false);
    }
  };

  const fillCredentials = (e: string, p: string) => {
    setLoginEmail(e);
    setLoginPassword(p);
    setLoginError("");
    setTab("login");
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel */}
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

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-8 overflow-y-auto">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <Shield size={24} className="text-primary" />
            <span className="font-bold text-xl text-foreground">SecureExam</span>
          </div>

          {/* Tab switcher */}
          <div className="flex bg-muted rounded-lg p-1 mb-8">
            <button
              onClick={() => { setTab("login"); setLoginError(""); }}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${tab === "login" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setTab("signup"); setSignupError(""); }}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-all ${tab === "signup" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              Create Account
            </button>
          </div>

          {/* LOGIN FORM */}
          {tab === "login" && (
            <>
              <div className="mb-6">
                <h3 className="text-2xl font-bold text-foreground mb-1">Welcome back</h3>
                <p className="text-muted-foreground text-sm">Enter your credentials to access the platform</p>
              </div>

              {loginError && (
                <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg p-3 mb-4 text-sm">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Email address</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} required
                      placeholder="you@institution.edu" autoComplete="email"
                      className="w-full pl-9 pr-4 py-2.5 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type={showLoginPw ? "text" : "password"} value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} required
                      placeholder="••••••••" autoComplete="current-password"
                      className="w-full pl-9 pr-10 py-2.5 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <button type="button" onClick={() => setShowLoginPw(!showLoginPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showLoginPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit" disabled={loginMutation.isPending}
                  className="w-full bg-primary text-primary-foreground py-2.5 rounded-lg font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loginMutation.isPending ? "Signing in…" : <>Sign In <ChevronRight size={15} /></>}
                </button>
              </form>

              <div className="mt-6">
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

              <p className="mt-6 text-center text-sm text-muted-foreground">
                Don't have an account?{" "}
                <button onClick={() => setTab("signup")} className="text-primary font-medium hover:underline">
                  Create one
                </button>
              </p>
            </>
          )}

          {/* SIGNUP FORM */}
          {tab === "signup" && (
            <>
              <div className="mb-6">
                <h3 className="text-2xl font-bold text-foreground mb-1">Create your account</h3>
                <p className="text-muted-foreground text-sm">Join SecureExam as a student or teacher</p>
              </div>

              {signupError && (
                <div className="bg-destructive/10 border border-destructive/20 text-destructive rounded-lg p-3 mb-4 text-sm">
                  {signupError}
                </div>
              )}

              <form onSubmit={handleSignup} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Full name</label>
                  <div className="relative">
                    <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text" value={signupName} onChange={(e) => setSignupName(e.target.value)} required
                      placeholder="Jane Smith" autoComplete="name"
                      className="w-full pl-9 pr-4 py-2.5 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Email address</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="email" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} required
                      placeholder="you@institution.edu" autoComplete="email"
                      className="w-full pl-9 pr-4 py-2.5 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">I am a…</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["student", "teacher"] as SignupRole[]).map((r) => (
                      <button
                        key={r} type="button" onClick={() => setSignupRole(r)}
                        className={`py-2.5 rounded-lg border-2 text-sm font-medium capitalize transition-all ${signupRole === r ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-muted-foreground"}`}
                      >
                        {r === "student" ? "Student" : "Teacher / Educator"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type={showSignupPw ? "text" : "password"} value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} required
                      placeholder="At least 6 characters" autoComplete="new-password"
                      className="w-full pl-9 pr-10 py-2.5 border border-input rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <button type="button" onClick={() => setShowSignupPw(!showSignupPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showSignupPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Confirm password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type={showSignupPw ? "text" : "password"} value={signupConfirm} onChange={(e) => setSignupConfirm(e.target.value)} required
                      placeholder="Repeat your password" autoComplete="new-password"
                      className={`w-full pl-9 pr-4 py-2.5 border rounded-lg bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring ${signupConfirm && signupConfirm !== signupPassword ? "border-destructive focus:ring-destructive/30" : "border-input"}`}
                    />
                  </div>
                  {signupConfirm && signupConfirm !== signupPassword && (
                    <p className="text-xs text-destructive mt-1">Passwords don't match</p>
                  )}
                </div>

                <button
                  type="submit" disabled={signupPending || (!!signupConfirm && signupConfirm !== signupPassword)}
                  className="w-full bg-primary text-primary-foreground py-2.5 rounded-lg font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {signupPending ? "Creating account…" : <>Create Account <ChevronRight size={15} /></>}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <button onClick={() => setTab("login")} className="text-primary font-medium hover:underline">
                  Sign in
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
