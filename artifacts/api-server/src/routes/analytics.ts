import { Router } from "express";
import { db, usersTable, examsTable, examSessionsTable, violationsTable, studentAnswersTable } from "@workspace/db";
import { eq, count, avg, max, min, sql } from "drizzle-orm";

const router = Router();

router.get("/system", async (req, res) => {
  const [{ total }] = await db.select({ total: count() }).from(usersTable);
  const [{ students }] = await db.select({ students: count() }).from(usersTable).where(eq(usersTable.role, "student"));
  const [{ teachers }] = await db.select({ teachers: count() }).from(usersTable).where(eq(usersTable.role, "teacher"));
  const [{ totalExams }] = await db.select({ totalExams: count() }).from(examsTable);
  const [{ activeExams }] = await db.select({ activeExams: count() }).from(examsTable).where(eq(examsTable.status, "active"));
  const [{ completedExams }] = await db.select({ completedExams: count() }).from(examsTable).where(eq(examsTable.status, "completed"));
  const [{ totalSessions }] = await db.select({ totalSessions: count() }).from(examSessionsTable);
  const [{ avgScore }] = await db.select({ avgScore: avg(examSessionsTable.score) }).from(examSessionsTable).where(eq(examSessionsTable.status, "completed"));
  const [{ totalViolations }] = await db.select({ totalViolations: count() }).from(violationsTable);

  const examsByStatus = await db.select({ status: examsTable.status, count: count() }).from(examsTable).groupBy(examsTable.status);
  const violationsByType = await db.select({ type: violationsTable.type, count: count() }).from(violationsTable).groupBy(violationsTable.type);

  const allSessions = await db.select({ score: examSessionsTable.score, totalPoints: examSessionsTable.totalPoints }).from(examSessionsTable).where(eq(examSessionsTable.status, "completed"));
  const scoreDistribution = [
    { range: "0-20%", count: 0 }, { range: "21-40%", count: 0 }, { range: "41-60%", count: 0 },
    { range: "61-80%", count: 0 }, { range: "81-100%", count: 0 },
  ];
  for (const s of allSessions) {
    if (!s.score || !s.totalPoints) continue;
    const pct = (Number(s.score) / s.totalPoints) * 100;
    if (pct <= 20) scoreDistribution[0].count++;
    else if (pct <= 40) scoreDistribution[1].count++;
    else if (pct <= 60) scoreDistribution[2].count++;
    else if (pct <= 80) scoreDistribution[3].count++;
    else scoreDistribution[4].count++;
  }

  const recentActivity = [
    { type: "exam_completed", description: `${Number(completedExams)} exams completed`, timestamp: new Date().toISOString() },
    { type: "violation_logged", description: `${Number(totalViolations)} total violations`, timestamp: new Date().toISOString() },
    { type: "user_registered", description: `${Number(total)} total users`, timestamp: new Date().toISOString() },
  ];

  res.json({
    totalUsers: Number(total),
    totalStudents: Number(students),
    totalTeachers: Number(teachers),
    totalExams: Number(totalExams),
    activeExams: Number(activeExams),
    completedExams: Number(completedExams),
    totalSessions: Number(totalSessions),
    averageScore: avgScore ? Number(avgScore) : 0,
    totalViolations: Number(totalViolations),
    recentActivity,
    examsByStatus: examsByStatus.map(e => ({ status: e.status, count: Number(e.count) })),
    violationsByType: violationsByType.map(v => ({ type: v.type, count: Number(v.count) })),
    scoreDistribution,
  });
});

router.get("/exams/:examId", async (req, res) => {
  const examId = parseInt(req.params.examId);
  const [exam] = await db.select().from(examsTable).where(eq(examsTable.id, examId));
  if (!exam) { res.status(404).json({ error: "Exam not found" }); return; }

  const sessions = await db.select().from(examSessionsTable).where(eq(examSessionsTable.examId, examId));
  const completed = sessions.filter(s => s.status === "completed" && s.score !== null && s.totalPoints);
  const scores = completed.map(s => s.totalPoints ? (Number(s.score) / s.totalPoints) * 100 : 0);
  const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const passRate = scores.length > 0 ? (scores.filter(s => s >= (exam.passingScore ?? 60)).length / scores.length) * 100 : 0;

  const [{ vCount }] = await db.select({ vCount: count() }).from(violationsTable).where(eq(violationsTable.examId, examId));
  const [{ totalEnrolled }] = await db.select({ totalEnrolled: count() }).from(examSessionsTable).where(eq(examSessionsTable.examId, examId));

  const scoreDistribution = [
    { range: "0-20%", count: 0 }, { range: "21-40%", count: 0 }, { range: "41-60%", count: 0 },
    { range: "61-80%", count: 0 }, { range: "81-100%", count: 0 },
  ];
  for (const s of scores) {
    if (s <= 20) scoreDistribution[0].count++;
    else if (s <= 40) scoreDistribution[1].count++;
    else if (s <= 60) scoreDistribution[2].count++;
    else if (s <= 80) scoreDistribution[3].count++;
    else scoreDistribution[4].count++;
  }

  res.json({
    examId,
    examTitle: exam.title,
    totalEnrolled: Number(totalEnrolled),
    totalCompleted: completed.length,
    averageScore: Number(avgScore.toFixed(2)),
    highestScore: scores.length > 0 ? Math.max(...scores) : 0,
    lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
    passRate: Number(passRate.toFixed(2)),
    averageDuration: 0,
    violationCount: Number(vCount),
    questionStats: [],
    scoreDistribution,
  });
});

router.get("/students/:studentId", async (req, res) => {
  const studentId = parseInt(req.params.studentId);
  const [student] = await db.select().from(usersTable).where(eq(usersTable.id, studentId));
  if (!student) { res.status(404).json({ error: "Student not found" }); return; }

  const sessions = await db.select().from(examSessionsTable).where(eq(examSessionsTable.studentId, studentId));
  const completed = sessions.filter(s => s.status === "completed" && s.score !== null);
  const scores = completed.map(s => s.totalPoints ? (Number(s.score) / s.totalPoints) * 100 : 0);
  const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

  const [{ vCount }] = await db.select({ vCount: count() }).from(violationsTable).where(eq(violationsTable.studentId, studentId));

  const recentExams = await Promise.all(completed.slice(-5).reverse().map(async (s) => {
    const [exam] = await db.select().from(examsTable).where(eq(examsTable.id, s.examId));
    return {
      examId: s.examId,
      examTitle: exam?.title,
      score: s.totalPoints ? Number(((Number(s.score) / s.totalPoints) * 100).toFixed(2)) : 0,
      status: s.status,
      completedAt: s.completedAt?.toISOString(),
    };
  }));

  const passRate = scores.length > 0 ? (scores.filter(s => s >= 60).length / scores.length) * 100 : 0;

  res.json({
    studentId,
    studentName: student.name,
    totalExamsTaken: sessions.length,
    averageScore: Number(avgScore.toFixed(2)),
    highestScore: scores.length > 0 ? Math.max(...scores) : 0,
    lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
    passRate: Number(passRate.toFixed(2)),
    totalViolations: Number(vCount),
    recentExams,
    performanceTrend: recentExams.map(e => ({ date: e.completedAt ?? new Date().toISOString(), score: e.score })),
  });
});

router.get("/violations/summary", async (req, res) => {
  const [{ total }] = await db.select({ total: count() }).from(violationsTable);
  const [{ critical }] = await db.select({ critical: count() }).from(violationsTable).where(eq(violationsTable.severity, "critical"));

  const byType = await db.select({ type: violationsTable.type, count: count() }).from(violationsTable).groupBy(violationsTable.type);
  const bySeverity = await db.select({ severity: violationsTable.severity, count: count() }).from(violationsTable).groupBy(violationsTable.severity);

  const recentViolations = await db.select().from(violationsTable).orderBy(sql`${violationsTable.timestamp} desc`).limit(5);
  const formattedRecent = await Promise.all(recentViolations.map(async (v) => {
    const [student] = await db.select().from(usersTable).where(eq(usersTable.id, v.studentId));
    const [exam] = await db.select().from(examsTable).where(eq(examsTable.id, v.examId));
    return {
      id: v.id, sessionId: v.sessionId, studentId: v.studentId, studentName: student?.name,
      examId: v.examId, examTitle: exam?.title, type: v.type, description: v.description,
      severity: v.severity, timestamp: v.timestamp.toISOString(), aiConfidence: v.aiConfidence ? Number(v.aiConfidence) : undefined,
    };
  }));

  const topOffenders = await db.select({ studentId: violationsTable.studentId, count: count() }).from(violationsTable).groupBy(violationsTable.studentId).orderBy(sql`count(*) desc`).limit(5);
  const formattedOffenders = await Promise.all(topOffenders.map(async (o) => {
    const [student] = await db.select().from(usersTable).where(eq(usersTable.id, o.studentId));
    return { studentId: o.studentId, studentName: student?.name, violationCount: Number(o.count) };
  }));

  const totalNum = Number(total);
  res.json({
    totalViolations: totalNum,
    criticalViolations: Number(critical),
    byType: byType.map(t => ({ type: t.type, count: Number(t.count), percentage: totalNum > 0 ? Number(((Number(t.count) / totalNum) * 100).toFixed(1)) : 0 })),
    bySeverity: bySeverity.map(s => ({ severity: s.severity, count: Number(s.count) })),
    recentViolations: formattedRecent,
    topOffenders: formattedOffenders,
  });
});

export default router;
