import { Router } from "express";
import { db, classesTable, classRostersTable, usersTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";
import { CreateClassBody, UpdateClassBody, AddStudentToClassBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const { teacherId } = req.query as { teacherId?: string };
  const rows = await db
    .select({
      id: classesTable.id,
      name: classesTable.name,
      subject: classesTable.subject,
      teacherId: classesTable.teacherId,
      teacherName: usersTable.name,
      description: classesTable.description,
      createdAt: classesTable.createdAt,
    })
    .from(classesTable)
    .leftJoin(usersTable, eq(classesTable.teacherId, usersTable.id))
    .where(teacherId ? eq(classesTable.teacherId, parseInt(teacherId)) : undefined);

  const counts = await db.select({ classId: classRostersTable.classId, cnt: count() }).from(classRostersTable).groupBy(classRostersTable.classId);
  const countMap = Object.fromEntries(counts.map(c => [c.classId, Number(c.cnt)]));

  res.json(rows.map(r => ({ ...r, studentCount: countMap[r.id] ?? 0, createdAt: r.createdAt.toISOString() })));
});

router.post("/", async (req, res) => {
  const parsed = CreateClassBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const [cls] = await db.insert(classesTable).values(parsed.data).returning();
  const [teacher] = await db.select().from(usersTable).where(eq(usersTable.id, cls.teacherId));
  res.status(201).json({ ...cls, teacherName: teacher?.name, studentCount: 0, createdAt: cls.createdAt.toISOString() });
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [row] = await db.select({ id: classesTable.id, name: classesTable.name, subject: classesTable.subject, teacherId: classesTable.teacherId, teacherName: usersTable.name, description: classesTable.description, createdAt: classesTable.createdAt })
    .from(classesTable).leftJoin(usersTable, eq(classesTable.teacherId, usersTable.id)).where(eq(classesTable.id, id));
  if (!row) { res.status(404).json({ error: "Class not found" }); return; }
  const [{ cnt }] = await db.select({ cnt: count() }).from(classRostersTable).where(eq(classRostersTable.classId, id));
  res.json({ ...row, studentCount: Number(cnt), createdAt: row.createdAt.toISOString() });
});

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = UpdateClassBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const [cls] = await db.update(classesTable).set(parsed.data).where(eq(classesTable.id, id)).returning();
  if (!cls) { res.status(404).json({ error: "Class not found" }); return; }
  res.json({ ...cls, createdAt: cls.createdAt.toISOString() });
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(classRostersTable).where(eq(classRostersTable.classId, id));
  await db.delete(classesTable).where(eq(classesTable.id, id));
  res.json({ message: "Class deleted" });
});

router.get("/:id/roster", async (req, res) => {
  const id = parseInt(req.params.id);
  const rows = await db.select({ id: usersTable.id, name: usersTable.name, email: usersTable.email, role: usersTable.role, isActive: usersTable.isActive, createdAt: usersTable.createdAt })
    .from(classRostersTable).innerJoin(usersTable, eq(classRostersTable.studentId, usersTable.id)).where(eq(classRostersTable.classId, id));
  res.json(rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })));
});

router.post("/:id/roster", async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = AddStudentToClassBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  await db.insert(classRostersTable).values({ classId: id, studentId: parsed.data.studentId }).onConflictDoNothing();
  res.json({ message: "Student added to class" });
});

router.delete("/:id/roster/:studentId", async (req, res) => {
  const classId = parseInt(req.params.id);
  const studentId = parseInt(req.params.studentId);
  await db.delete(classRostersTable).where(and(eq(classRostersTable.classId, classId), eq(classRostersTable.studentId, studentId)));
  res.json({ message: "Student removed from class" });
});

export default router;
