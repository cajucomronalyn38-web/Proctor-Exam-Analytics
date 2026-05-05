import { Router } from "express";
import { db, examsTable, questionsTable, classesTable, usersTable, classRostersTable } from "@workspace/db";
import { eq, and, count, inArray, SQL } from "drizzle-orm";
import { CreateExamBody, UpdateExamBody, AddQuestionToExamBody } from "@workspace/api-zod";

const router = Router();

async function formatExam(exam: typeof examsTable.$inferSelect) {
  const [cls] = exam.classId ? await db.select().from(classesTable).where(eq(classesTable.id, exam.classId)) : [];
  const [teacher] = await db.select().from(usersTable).where(eq(usersTable.id, exam.teacherId));
  const [{ cnt }] = await db.select({ cnt: count() }).from(questionsTable).where(eq(questionsTable.examId, exam.id));
  const points = await db.select({ p: questionsTable.points }).from(questionsTable).where(eq(questionsTable.examId, exam.id));
  const totalPoints = points.reduce((sum, q) => sum + (q.p ?? 0), 0);
  return {
    id: exam.id,
    title: exam.title,
    subject: exam.subject,
    classId: exam.classId,
    className: cls?.name,
    teacherId: exam.teacherId,
    teacherName: teacher?.name,
    description: exam.description,
    startTime: exam.startTime?.toISOString(),
    endTime: exam.endTime?.toISOString(),
    durationMinutes: exam.durationMinutes,
    status: exam.status,
    totalPoints,
    questionCount: Number(cnt),
    passingScore: exam.passingScore,
    proctored: exam.proctored,
    createdAt: exam.createdAt.toISOString(),
  };
}

router.get("/student/:studentId", async (req, res) => {
  const studentId = parseInt(req.params.studentId);
  const rosterRows = await db.select({ classId: classRostersTable.classId }).from(classRostersTable).where(eq(classRostersTable.studentId, studentId));
  const classIds = rosterRows.map(r => r.classId);
  let exams: typeof examsTable.$inferSelect[] = [];
  if (classIds.length > 0) {
    exams = await db.select().from(examsTable).where(inArray(examsTable.classId, classIds));
  }
  const allExams = await db.select().from(examsTable).where(eq(examsTable.status, "active"));
  const combined = [...exams, ...allExams.filter(e => !exams.find(x => x.id === e.id))];
  const results = await Promise.all(combined.map(formatExam));
  res.json(results);
});

router.get("/", async (req, res) => {
  const { teacherId, classId, status } = req.query as { teacherId?: string; classId?: string; status?: string };
  const conditions: SQL[] = [];
  if (teacherId) conditions.push(eq(examsTable.teacherId, parseInt(teacherId)));
  if (classId) conditions.push(eq(examsTable.classId, parseInt(classId)));
  if (status) conditions.push(eq(examsTable.status, status as "draft" | "scheduled" | "active" | "completed" | "cancelled"));
  const exams = await db.select().from(examsTable).where(conditions.length > 0 ? and(...conditions) : undefined);
  const results = await Promise.all(exams.map(formatExam));
  res.json(results);
});

router.post("/", async (req, res) => {
  const parsed = CreateExamBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const { startTime, endTime, ...rest } = parsed.data;
  const [exam] = await db.insert(examsTable).values({
    ...rest,
    startTime: startTime ? new Date(startTime) : undefined,
    endTime: endTime ? new Date(endTime) : undefined,
  }).returning();
  res.status(201).json(await formatExam(exam));
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [exam] = await db.select().from(examsTable).where(eq(examsTable.id, id));
  if (!exam) { res.status(404).json({ error: "Exam not found" }); return; }
  const questions = await db.select().from(questionsTable).where(eq(questionsTable.examId, id));
  const formatted = await formatExam(exam);
  res.json({ ...formatted, questions: questions.map(q => ({ ...q, createdAt: q.createdAt.toISOString() })) });
});

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = UpdateExamBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const { startTime, endTime, ...rest } = parsed.data;
  const [exam] = await db.update(examsTable).set({
    ...rest,
    startTime: startTime ? new Date(startTime) : undefined,
    endTime: endTime ? new Date(endTime) : undefined,
  }).where(eq(examsTable.id, id)).returning();
  if (!exam) { res.status(404).json({ error: "Exam not found" }); return; }
  res.json(await formatExam(exam));
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(questionsTable).where(eq(questionsTable.examId, id));
  await db.delete(examsTable).where(eq(examsTable.id, id));
  res.json({ message: "Exam deleted" });
});

router.post("/:id/questions", async (req, res) => {
  const examId = parseInt(req.params.id);
  const parsed = AddQuestionToExamBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const [q] = await db.insert(questionsTable).values({ ...parsed.data, examId }).returning();
  res.status(201).json({ ...q, createdAt: q.createdAt.toISOString() });
});

export default router;
