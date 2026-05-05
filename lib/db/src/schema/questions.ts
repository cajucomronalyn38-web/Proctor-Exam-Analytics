import { pgTable, text, serial, timestamp, integer, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { questionBanksTable } from "./questionBanks";

export const questionsTable = pgTable("questions", {
  id: serial("id").primaryKey(),
  bankId: integer("bank_id").references(() => questionBanksTable.id),
  examId: integer("exam_id"),
  text: text("text").notNull(),
  type: text("type", { enum: ["multiple_choice", "true_false", "short_answer", "essay"] }).notNull(),
  options: json("options").$type<string[]>(),
  correctAnswer: text("correct_answer"),
  points: integer("points").notNull().default(1),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertQuestionSchema = createInsertSchema(questionsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type Question = typeof questionsTable.$inferSelect;
