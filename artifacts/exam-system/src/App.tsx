import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import AdminDashboard from "@/pages/admin/dashboard";
import AdminUsers from "@/pages/admin/users";
import AdminViolations from "@/pages/admin/violations";
import AdminAnalytics from "@/pages/admin/analytics";
import AdminSettings from "@/pages/admin/settings";
import TeacherDashboard from "@/pages/teacher/dashboard";
import TeacherExams from "@/pages/teacher/exams";
import TeacherExamDetail from "@/pages/teacher/exam-detail";
import TeacherQuestionBanks from "@/pages/teacher/question-banks";
import TeacherQuestionBankDetail from "@/pages/teacher/question-bank-detail";
import TeacherProctoring from "@/pages/teacher/proctoring";
import TeacherGrading from "@/pages/teacher/grading";
import TeacherClasses from "@/pages/teacher/classes";
import StudentDashboard from "@/pages/student/dashboard";
import StudentExams from "@/pages/student/exams";
import TakeExam from "@/pages/student/take-exam";
import ExamResults from "@/pages/student/results";
import StudentProfile from "@/pages/student/profile";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30000 } },
});

function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: string }) {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Redirect to="/login" />;
  if (role && user?.role !== role) return <Redirect to="/login" />;
  return <>{children}</>;
}

function RoleRedirect() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Redirect to="/login" />;
  if (user?.role === "admin") return <Redirect to="/admin/dashboard" />;
  if (user?.role === "teacher") return <Redirect to="/teacher/dashboard" />;
  if (user?.role === "student") return <Redirect to="/student/dashboard" />;
  return <Redirect to="/login" />;
}

function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={RoleRedirect} />
      <Route path="/login" component={LoginPage} />
      <Route path="/admin/dashboard">
        <ProtectedRoute role="admin"><AdminDashboard /></ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute role="admin"><AdminUsers /></ProtectedRoute>
      </Route>
      <Route path="/admin/violations">
        <ProtectedRoute role="admin"><AdminViolations /></ProtectedRoute>
      </Route>
      <Route path="/admin/analytics">
        <ProtectedRoute role="admin"><AdminAnalytics /></ProtectedRoute>
      </Route>
      <Route path="/admin/settings">
        <ProtectedRoute role="admin"><AdminSettings /></ProtectedRoute>
      </Route>
      <Route path="/teacher/dashboard">
        <ProtectedRoute role="teacher"><TeacherDashboard /></ProtectedRoute>
      </Route>
      <Route path="/teacher/exams">
        <ProtectedRoute role="teacher"><TeacherExams /></ProtectedRoute>
      </Route>
      <Route path="/teacher/exams/:id">
        <ProtectedRoute role="teacher"><TeacherExamDetail /></ProtectedRoute>
      </Route>
      <Route path="/teacher/question-banks">
        <ProtectedRoute role="teacher"><TeacherQuestionBanks /></ProtectedRoute>
      </Route>
      <Route path="/teacher/question-banks/:id">
        <ProtectedRoute role="teacher"><TeacherQuestionBankDetail /></ProtectedRoute>
      </Route>
      <Route path="/teacher/proctoring">
        <ProtectedRoute role="teacher"><TeacherProctoring /></ProtectedRoute>
      </Route>
      <Route path="/teacher/grading">
        <ProtectedRoute role="teacher"><TeacherGrading /></ProtectedRoute>
      </Route>
      <Route path="/teacher/classes">
        <ProtectedRoute role="teacher"><TeacherClasses /></ProtectedRoute>
      </Route>
      <Route path="/student/dashboard">
        <ProtectedRoute role="student"><StudentDashboard /></ProtectedRoute>
      </Route>
      <Route path="/student/exams">
        <ProtectedRoute role="student"><StudentExams /></ProtectedRoute>
      </Route>
      <Route path="/student/exams/:id/take">
        <ProtectedRoute role="student"><TakeExam /></ProtectedRoute>
      </Route>
      <Route path="/student/results/:sessionId">
        <ProtectedRoute role="student"><ExamResults /></ProtectedRoute>
      </Route>
      <Route path="/student/profile">
        <ProtectedRoute role="student"><StudentProfile /></ProtectedRoute>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AppRoutes />
          </WouterRouter>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
