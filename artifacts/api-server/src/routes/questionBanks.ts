import { Router } from "express";
import { db, questionBanksTable, questionsTable, usersTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";
import { CreateQuestionBankBody, UpdateQuestionBankBody, AddQuestionToBankBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const { teacherId } = req.query as { teacherId?: string };
  const rows = await db
    .select({ id: questionBanksTable.id, name: questionBanksTable.name, subject: questionBanksTable.subject, teacherId: questionBanksTable.teacherId, teacherName: usersTable.name, description: questionBanksTable.description, createdAt: questionBanksTable.createdAt })
    .from(questionBanksTable)
    .leftJoin(usersTable, eq(questionBanksTable.teacherId, usersTable.id))
    .where(teacherId ? eq(questionBanksTable.teacherId, parseInt(teacherId)) : undefined);

  const counts = await db.select({ bankId: questionsTable.bankId, cnt: count() }).from(questionsTable).groupBy(questionsTable.bankId);
  const countMap = Object.fromEntries(counts.filter(c => c.bankId !== null).map(c => [c.bankId!, Number(c.cnt)]));

  res.json(rows.map(r => ({ ...r, questionCount: countMap[r.id] ?? 0, createdAt: r.createdAt.toISOString() })));
});

router.post("/", async (req, res) => {
  const parsed = CreateQuestionBankBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const [bank] = await db.insert(questionBanksTable).values(parsed.data).returning();
  const [teacher] = await db.select().from(usersTable).where(eq(usersTable.id, bank.teacherId));
  res.status(201).json({ ...bank, teacherName: teacher?.name, questionCount: 0, createdAt: bank.createdAt.toISOString() });
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [row] = await db.select({ id: questionBanksTable.id, name: questionBanksTable.name, subject: questionBanksTable.subject, teacherId: questionBanksTable.teacherId, teacherName: usersTable.name, description: questionBanksTable.description, createdAt: questionBanksTable.createdAt })
    .from(questionBanksTable).leftJoin(usersTable, eq(questionBanksTable.teacherId, usersTable.id)).where(eq(questionBanksTable.id, id));
  if (!row) { res.status(404).json({ error: "Question bank not found" }); return; }
  const [{ cnt }] = await db.select({ cnt: count() }).from(questionsTable).where(eq(questionsTable.bankId, id));
  res.json({ ...row, questionCount: Number(cnt), createdAt: row.createdAt.toISOString() });
});

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = UpdateQuestionBankBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const [bank] = await db.update(questionBanksTable).set(parsed.data).where(eq(questionBanksTable.id, id)).returning();
  if (!bank) { res.status(404).json({ error: "Question bank not found" }); return; }
  res.json({ ...bank, createdAt: bank.createdAt.toISOString() });
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(questionsTable).where(eq(questionsTable.bankId, id));
  await db.delete(questionBanksTable).where(eq(questionBanksTable.id, id));
  res.json({ message: "Question bank deleted" });
});

router.get("/:id/questions", async (req, res) => {
  const id = parseInt(req.params.id);
  const questions = await db.select().from(questionsTable).where(eq(questionsTable.bankId, id));
  res.json(questions.map(q => ({ ...q, createdAt: q.createdAt.toISOString() })));
});

router.post("/:id/questions", async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = AddQuestionToBankBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const [q] = await db.insert(questionsTable).values({ ...parsed.data, bankId: id }).returning();
  res.status(201).json({ ...q, createdAt: q.createdAt.toISOString() });
});

export default router;
