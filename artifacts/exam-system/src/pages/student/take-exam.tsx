import { useState, useEffect, useCallback } from "react";
import { useRoute, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useGetExam, useStartExamSession, useSaveAnswer, useSubmitSession, useCreateViolation, getGetExamQueryKey } from "@workspace/api-client-react";
import { Shield, Clock, AlertTriangle, ChevronLeft, ChevronRight, Send } from "lucide-react";

export default function TakeExam() {
  const [, params] = useRoute("/student/exams/:id/take");
  const examId = Number(params?.id);
  const [, navigate] = useLocation();
  const { user } = useAuth();

  const { data: exam } = useGetExam(examId, { query: { queryKey: getGetExamQueryKey(examId), enabled: !!examId } });

  const [sessionId, setSessionId] = useState<number | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [started, setStarted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [violations, setViolations] = useState<string[]>([]);

  const startMutation = useStartExamSession({
    mutation: {
      onSuccess: (data) => {
        setSessionId(data.id);
        setStarted(true);
        setTimeLeft((exam?.durationMinutes ?? 60) * 60);
      },
    },
  });

  const saveAnswerMutation = useSaveAnswer({});
  const submitMutation = useSubmitSession({
    mutation: {
      onSuccess: (data) => {
        setSubmitted(true);
        setTimeout(() => navigate(`/student/results/${data.id}`), 1500);
      },
    },
  });

  const violationMutation = useCreateViolation({});

  const reportViolation = useCallback((type: string) => {
    if (!sessionId || !user) return;
    violationMutation.mutate({
      data: { sessionId, studentId: user.id, examId, type: type as any, severity: "medium", description: `Auto-detected: ${type.replace(/_/g, " ")}`, timestamp: new Date().toISOString() },
    });
    setViolations(p => [...p, type]);
  }, [sessionId, user, examId]);

  useEffect(() => {
    if (!started) return;
    const handleBlur = () => reportViolation("window_blur");
    const handleVis = () => { if (document.hidden) reportViolation("tab_switch"); };
    const handleCopy = () => reportViolation("copy_paste");
    window.addEventListener("blur", handleBlur);
    document.addEventListener("visibilitychange", handleVis);
    document.addEventListener("copy", handleCopy);
    return () => {
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("visibilitychange", handleVis);
      document.removeEventListener("copy", handleCopy);
    };
  }, [started, reportViolation]);

  useEffect(() => {
    if (!started || timeLeft === null) return;
    if (timeLeft <= 0) { handleSubmit(); return; }
    const t = setTimeout(() => setTimeLeft(p => (p ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [started, timeLeft]);

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const handleAnswer = (questionId: number, answer: string) => {
    setAnswers(p => ({ ...p, [questionId]: answer }));
    if (sessionId) {
      saveAnswerMutation.mutate({ id: sessionId, data: { questionId, answer } });
    }
  };

  const handleSubmit = () => {
    if (!sessionId) return;
    submitMutation.mutate({
      id: sessionId,
      data: { answers: Object.entries(answers).map(([qId, a]) => ({ questionId: Number(qId), answer: a })) },
    });
  };

  const questions = exam?.questions ?? [];
  const q = questions[currentQ];
  const answeredCount = Object.keys(answers).length;

  if (submitted) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4"><Send size={28} className="text-emerald-600" /></div>
        <h2 className="text-xl font-bold text-foreground mb-2">Exam Submitted!</h2>
        <p className="text-muted-foreground">Redirecting to your results...</p>
      </div>
    </div>
  );

  if (!started) return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-xl p-8 max-w-md w-full shadow-lg">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-primary/10 rounded-lg"><Shield size={24} className="text-primary" /></div>
          <div>
            <h2 className="font-bold text-lg text-foreground">{exam?.title}</h2>
            <p className="text-sm text-muted-foreground">{exam?.subject}</p>
          </div>
        </div>
        <div className="space-y-3 mb-6">
          {[
            ["Duration", `${exam?.durationMinutes ?? 0} minutes`],
            ["Questions", `${exam?.questionCount ?? 0} questions`],
            ["Total Points", `${exam?.totalPoints ?? 0} points`],
            ["Passing Score", `${exam?.passingScore ?? 0}%`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between text-sm border-b border-border pb-2">
              <span className="text-muted-foreground">{k}</span>
              <span className="font-medium text-foreground">{v}</span>
            </div>
          ))}
        </div>
        {exam?.proctored && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-5 flex gap-2">
            <AlertTriangle size={16} className="text-amber-600 mt-0.5 shrink-0" />
            <div className="text-xs text-amber-800">
              <p className="font-semibold mb-0.5">Proctored Exam</p>
              <p>Your session will be monitored. Switching tabs, copying, or leaving the window will be flagged as violations.</p>
            </div>
          </div>
        )}
        <button
          onClick={() => startMutation.mutate({ data: { examId, studentId: user!.id } })}
          disabled={startMutation.isPending}
          className="w-full bg-primary text-primary-foreground py-3 rounded-lg font-semibold hover:opacity-90 disabled:opacity-60 transition-opacity"
        >
          {startMutation.isPending ? "Starting..." : "Begin Exam"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-10 bg-card border-b border-border px-6 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Shield size={18} className="text-primary" />
          <span className="font-semibold text-foreground text-sm">{exam?.title}</span>
          {violations.length > 0 && (
            <span className="flex items-center gap-1 text-xs text-rose-600 bg-rose-50 px-2 py-0.5 rounded">
              <AlertTriangle size={11} />{violations.length} violation{violations.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-1.5 text-sm font-mono font-bold ${timeLeft !== null && timeLeft < 300 ? "text-red-600 animate-pulse" : "text-foreground"}`}>
            <Clock size={15} />{timeLeft !== null ? formatTime(timeLeft) : "--:--"}
          </div>
          <span className="text-xs text-muted-foreground">{answeredCount}/{questions.length} answered</span>
          <button onClick={handleSubmit} disabled={submitMutation.isPending}
            className="flex items-center gap-1.5 bg-primary text-primary-foreground px-4 py-1.5 rounded-lg text-sm font-medium hover:opacity-90 disabled:opacity-60">
            <Send size={13} />Submit
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-48 border-r border-border p-3 overflow-y-auto shrink-0">
          <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Questions</p>
          <div className="grid grid-cols-4 gap-1">
            {questions.map((qq, i) => (
              <button key={qq.id} onClick={() => setCurrentQ(i)}
                className={`w-full aspect-square rounded text-xs font-medium transition-colors ${i === currentQ ? "bg-primary text-primary-foreground" : answers[qq.id] ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
                {i + 1}
              </button>
            ))}
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto p-6">
          {q && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Question {currentQ + 1} of {questions.length} · {q.points} point{q.points !== 1 ? "s" : ""}</p>
                <p className="text-base font-medium text-foreground leading-relaxed">{q.text}</p>
              </div>

              {q.type === "multiple_choice" && Array.isArray(q.options) && (
                <div className="space-y-2">
                  {q.options.map((opt, i) => (
                    <button key={i} onClick={() => handleAnswer(q.id, opt)}
                      className={`w-full text-left p-4 rounded-lg border-2 transition-all text-sm ${answers[q.id] === opt ? "border-primary bg-primary/5 text-foreground" : "border-border hover:border-muted-foreground text-foreground"}`}>
                      <span className="font-bold text-muted-foreground mr-2">{String.fromCharCode(65 + i)}.</span>{opt}
                    </button>
                  ))}
                </div>
              )}

              {q.type === "true_false" && (
                <div className="flex gap-3">
                  {["True", "False"].map(opt => (
                    <button key={opt} onClick={() => handleAnswer(q.id, opt)}
                      className={`flex-1 py-4 rounded-lg border-2 font-semibold transition-all text-sm ${answers[q.id] === opt ? "border-primary bg-primary/5 text-primary" : "border-border hover:border-muted-foreground text-foreground"}`}>
                      {opt}
                    </button>
                  ))}
                </div>
              )}

              {(q.type === "short_answer" || q.type === "essay") && (
                <textarea value={answers[q.id] ?? ""} onChange={e => handleAnswer(q.id, e.target.value)}
                  rows={q.type === "essay" ? 8 : 3} placeholder="Type your answer here..."
                  className="w-full border border-input rounded-lg px-4 py-3 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
              )}

              <div className="flex justify-between pt-2">
                <button onClick={() => setCurrentQ(p => Math.max(0, p - 1))} disabled={currentQ === 0}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors">
                  <ChevronLeft size={16} />Previous
                </button>
                <button onClick={() => setCurrentQ(p => Math.min(questions.length - 1, p + 1))} disabled={currentQ === questions.length - 1}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors">
                  Next<ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
