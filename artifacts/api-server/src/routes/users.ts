import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq, like, and, SQL } from "drizzle-orm";
import { CreateUserBody, UpdateUserBody } from "@workspace/api-zod";

const router = Router();

router.get("/", async (req, res) => {
  const { role, search } = req.query as { role?: string; search?: string };
  const conditions: SQL[] = [];
  if (role) conditions.push(eq(usersTable.role, role as "admin" | "teacher" | "student"));
  if (search) conditions.push(like(usersTable.name, `%${search}%`));

  const users = await db.select().from(usersTable).where(conditions.length > 0 ? and(...conditions) : undefined);
  res.json(users.map(u => ({
    id: u.id, name: u.name, email: u.email, role: u.role,
    isActive: u.isActive, createdAt: u.createdAt.toISOString(),
  })));
});

router.post("/", async (req, res) => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const { name, email, password, role } = parsed.data;
  const [user] = await db.insert(usersTable).values({
    name, email, passwordHash: password, role,
  }).returning();
  res.status(201).json({
    id: user.id, name: user.name, email: user.email, role: user.role,
    isActive: user.isActive, createdAt: user.createdAt.toISOString(),
  });
});

router.get("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json({
    id: user.id, name: user.name, email: user.email, role: user.role,
    isActive: user.isActive, createdAt: user.createdAt.toISOString(),
  });
});

router.put("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: "Invalid request body" }); return; }
  const [user] = await db.update(usersTable).set(parsed.data).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json({
    id: user.id, name: user.name, email: user.email, role: user.role,
    isActive: user.isActive, createdAt: user.createdAt.toISOString(),
  });
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(usersTable).where(eq(usersTable.id, id));
  res.json({ message: "User deleted" });
});

export default router;
