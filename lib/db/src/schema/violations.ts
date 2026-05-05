import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { examsTable } from "./exams";
import { examSessionsTable } from "./sessions";

export const violationsTable = pgTable("violations", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => examSessionsTable.id),
  studentId: integer("student_id").notNull().references(() => usersTable.id),
  examId: integer("exam_id").notNull().references(() => examsTable.id),
  type: text("type", {
    enum: ["tab_switch", "face_not_detected", "multiple_faces", "looking_away", "phone_detected", "suspicious_noise", "copy_paste", "keyboard_shortcut", "screen_share_attempt", "window_blur"]
  }).notNull(),
  description: text("description"),
  severity: text("severity", { enum: ["low", "medium", "high", "critical"] }).notNull(),
  aiConfidence: numeric("ai_confidence", { precision: 4, scale: 3 }),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
});

export const insertViolationSchema = createInsertSchema(violationsTable).omit({ id: true, timestamp: true });
export type InsertViolation = z.infer<typeof insertViolationSchema>;
export type Violation = typeof violationsTable.$inferSelect;
