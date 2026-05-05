import { Router } from "express";
import { db, examSessionsTable, studentAnswersTable, questionsTable, examsTable, usersTable, violationsTable } from "@workspace/db";
import { eq, and, count, SQL } from "drizzle-orm";
import { StartExamSessionBody, SubmitSessionBody, SaveAnswerBody, GradeSessionBody } from "@workspace/api-zod";

const router = Router();

async function formatSession(session: typeof examSessionsTable.$inferSelect) {
  const [exam] = await db.select().from(examsTable).where(eq(examsTable.id, session.examId));
  const [student] = await db.select().from(usersTable).where(eq(usersTable.id, session.studentId));
  const [{ cnt }] = await db.select({ cnt: count() }).from(violationsTable).where(eq(violationsTable.sessionId, session.id));
  return {
    id: session.id,
    examId: session.examId,
    examTitle: exam?.title,
    studentId: session.studentId,
    studentName: student?.name,
    startedAt: session.startedAt.toISOString(),
    completedAt: session.completedAt?.toISOString(),
    score: session.score ? Number(session.score) : undefined,
    totalPoints: session.totalPoints,
    status: session.status,
    violationCount: Number(cnt),
    feedback: session.feedback,
    createdAt: session.createdAt.toISOString(),
  };
}

router.get("/", async (req, res) => {
  const { examId, studentId, status } = req.query as { examId?: string; studentId?: string; status?: string };
  const conditions: SQL[] = [];
  if (examId) conditions.push(eq(examSessionsTable.examId, parseInt(examId)));
  if (studentId) conditions.push(eq(examSessionsTable.studentId, parseInt(studentId)));
  if (status) conditions.push(eq(examSessionsTable.status, status as "in_progress" | "completed" | "flagged" | "terminated"));
  const sessions = await db.select().from(examSessionsTable).where(conditions.length > 0 ? and(...conditions) : undefined);
  const results = await Promise.all(sessions.map(formatSession));
  res.json(results);
});

router.post("/", async (req, res) => {
  const parsed = StartExamSessionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const [session] = await db.insert(examSessionsTable).values({
    examId: parsed.data.examId,
    studentId: parsed.data.studentId,
    status: "in_progress",
  }).returning();
  res.status(201).json(await formatSession(session));
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [session] = await db.select().from(examSessionsTable).where(eq(examSessionsTable.id, id));
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }
  const answers = await db.select().from(studentAnswersTable).where(eq(studentAnswersTable.sessionId, id));
  const [exam] = await db.select().from(examsTable).where(eq(examsTable.id, session.examId));
  const questions = exam ? await db.select().from(questionsTable).where(eq(questionsTable.examId, exam.id)) : [];
  const formatted = await formatSession(session);
  res.json({
    ...formatted,
    answers: answers.map(a => ({ ...a, pointsEarned: a.pointsEarned ? Number(a.pointsEarned) : undefined, createdAt: a.createdAt.toISOString() })),
    exam: exam ? {
      ...exam,
      startTime: exam.startTime?.toISOString(),
      endTime: exam.endTime?.toISOString(),
      createdAt: exam.createdAt.toISOString(),
      questions: questions.map(q => ({ ...q, createdAt: q.createdAt.toISOString() })),
    } : undefined,
  });
});

router.post("/:id/submit", async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = SubmitSessionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }

  const [session] = await db.select().from(examSessionsTable).where(eq(examSessionsTable.id, id));
  if (!session) { res.status(404).json({ error: "Session not found" }); return; }

  for (const a of parsed.data.answers) {
    const existing = await db.select().from(studentAnswersTable).where(and(eq(studentAnswersTable.sessionId, id), eq(studentAnswersTable.questionId, a.questionId)));
    const [question] = await db.select().from(questionsTable).where(eq(questionsTable.id, a.questionId));
    const isCorrect = question?.correctAnswer !== null && question?.correctAnswer !== undefined
      ? a.answer.toLowerCase().trim() === (question.correctAnswer ?? "").toLowerCase().trim()
      : null;
    const pointsEarned = isCorrect === true ? String(question?.points ?? 0) : isCorrect === false ? "0" : null;

    if (existing.length > 0) {
      await db.update(studentAnswersTable).set({ answer: a.answer, isCorrect: isCorrect === true ? "true" : isCorrect === false ? "false" : null, pointsEarned }).where(and(eq(studentAnswersTable.sessionId, id), eq(studentAnswersTable.questionId, a.questionId)));
    } else {
      await db.insert(studentAnswersTable).values({ sessionId: id, questionId: a.questionId, answer: a.answer, isCorrect: isCorrect === true ? "true" : isCorrect === false ? "false" : null, pointsEarned });
    }
  }

  const allAnswers = await db.select().from(studentAnswersTable).where(eq(studentAnswersTable.sessionId, id));
  const totalScore = allAnswers.reduce((sum, a) => sum + (a.pointsEarned ? Number(a.pointsEarned) : 0), 0);
  const questions = await db.select().from(questionsTable).where(eq(questionsTable.examId, session.examId));
  const totalPoints = questions.reduce((sum, q) => sum + (q.points ?? 0), 0);

  const [updated] = await db.update(examSessionsTable).set({
    status: "completed",
    completedAt: new Date(),
    score: String(totalScore),
    totalPoints,
  }).where(eq(examSessionsTable.id, id)).returning();

  res.json(await formatSession(updated));
});

router.post("/:id/answers", async (req, res) => {
  const sessionId = parseInt(req.params.id);
  const parsed = SaveAnswerBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const { questionId, answer } = parsed.data;
  const existing = await db.select().from(studentAnswersTable).where(and(eq(studentAnswersTable.sessionId, sessionId), eq(studentAnswersTable.questionId, questionId)));
  let row;
  if (existing.length > 0) {
    [row] = await db.update(studentAnswersTable).set({ answer }).where(and(eq(studentAnswersTable.sessionId, sessionId), eq(studentAnswersTable.questionId, questionId))).returning();
  } else {
    [row] = await db.insert(studentAnswersTable).values({ sessionId, questionId, answer }).returning();
  }
  res.json({ ...row, pointsEarned: row.pointsEarned ? Number(row.pointsEarned) : undefined, createdAt: row.createdAt.toISOString() });
});

router.post("/:id/grade", async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = GradeSessionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }

  for (const grade of parsed.data.grades) {
    await db.update(studentAnswersTable).set({
      pointsEarned: String(grade.points),
      feedback: grade.feedback,
    }).where(eq(studentAnswersTable.id, grade.answerId));
  }

  const allAnswers = await db.select().from(studentAnswersTable).where(eq(studentAnswersTable.sessionId, id));
  const totalScore = allAnswers.reduce((sum, a) => sum + (a.pointsEarned ? Number(a.pointsEarned) : 0), 0);

  const [updated] = await db.update(examSessionsTable).set({
    score: String(totalScore),
    feedback: parsed.data.feedback,
    status: "completed",
  }).where(eq(examSessionsTable.id, id)).returning();

  res.json(await formatSession(updated));
});

export default router;
