import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { examsTable } from "./exams";
import { questionsTable } from "./questions";

export const examSessionsTable = pgTable("exam_sessions", {
  id: serial("id").primaryKey(),
  examId: integer("exam_id").notNull().references(() => examsTable.id),
  studentId: integer("student_id").notNull().references(() => usersTable.id),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  score: numeric("score", { precision: 5, scale: 2 }),
  totalPoints: integer("total_points"),
  status: text("status", { enum: ["in_progress", "completed", "flagged", "terminated"] }).notNull().default("in_progress"),
  feedback: text("feedback"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const studentAnswersTable = pgTable("student_answers", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull().references(() => examSessionsTable.id),
  questionId: integer("question_id").notNull().references(() => questionsTable.id),
  answer: text("answer").notNull(),
  isCorrect: text("is_correct"),
  pointsEarned: numeric("points_earned", { precision: 5, scale: 2 }),
  feedback: text("feedback"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertExamSessionSchema = createInsertSchema(examSessionsTable).omit({ id: true, createdAt: true });
export type InsertExamSession = z.infer<typeof insertExamSessionSchema>;
export type ExamSession = typeof examSessionsTable.$inferSelect;

export const insertStudentAnswerSchema = createInsertSchema(studentAnswersTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertStudentAnswer = z.infer<typeof insertStudentAnswerSchema>;
export type StudentAnswer = typeof studentAnswersTable.$inferSelect;
