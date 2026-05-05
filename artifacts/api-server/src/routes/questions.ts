import { Router } from "express";
import { db, questionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateQuestionBody } from "@workspace/api-zod";

const router = Router();

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = UpdateQuestionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const [q] = await db.update(questionsTable).set(parsed.data).where(eq(questionsTable.id, id)).returning();
  if (!q) { res.status(404).json({ error: "Question not found" }); return; }
  res.json({ ...q, createdAt: q.createdAt.toISOString() });
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(questionsTable).where(eq(questionsTable.id, id));
  res.json({ message: "Question deleted" });
});

export default router;
