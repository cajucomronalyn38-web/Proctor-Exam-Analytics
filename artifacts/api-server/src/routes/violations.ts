import { Router } from "express";
import { db, violationsTable, usersTable, examsTable } from "@workspace/db";
import { eq, and, SQL } from "drizzle-orm";
import { CreateViolationBody } from "@workspace/api-zod";

const router = Router();

async function formatViolation(v: typeof violationsTable.$inferSelect) {
  const [student] = await db.select().from(usersTable).where(eq(usersTable.id, v.studentId));
  const [exam] = await db.select().from(examsTable).where(eq(examsTable.id, v.examId));
  return {
    id: v.id,
    sessionId: v.sessionId,
    studentId: v.studentId,
    studentName: student?.name,
    examId: v.examId,
    examTitle: exam?.title,
    type: v.type,
    description: v.description,
    severity: v.severity,
    timestamp: v.timestamp.toISOString(),
    aiConfidence: v.aiConfidence ? Number(v.aiConfidence) : undefined,
  };
}

router.get("/", async (req, res) => {
  const { sessionId, studentId, examId, severity } = req.query as { sessionId?: string; studentId?: string; examId?: string; severity?: string };
  const conditions: SQL[] = [];
  if (sessionId) conditions.push(eq(violationsTable.sessionId, parseInt(sessionId)));
  if (studentId) conditions.push(eq(violationsTable.studentId, parseInt(studentId)));
  if (examId) conditions.push(eq(violationsTable.examId, parseInt(examId)));
  if (severity) conditions.push(eq(violationsTable.severity, severity as "low" | "medium" | "high" | "critical"));
  const rows = await db.select().from(violationsTable).where(conditions.length > 0 ? and(...conditions) : undefined);
  const results = await Promise.all(rows.map(formatViolation));
  res.json(results);
});

router.post("/", async (req, res) => {
  const parsed = CreateViolationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const [v] = await db.insert(violationsTable).values({
    ...parsed.data,
    aiConfidence: parsed.data.aiConfidence !== undefined ? String(parsed.data.aiConfidence) : undefined,
  }).returning();
  res.status(201).json(await formatViolation(v));
});

export default router;
