import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import classesRouter from "./classes";
import questionBanksRouter from "./questionBanks";
import questionsRouter from "./questions";
import examsRouter from "./exams";
import sessionsRouter from "./sessions";
import violationsRouter from "./violations";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/users", usersRouter);
router.use("/classes", classesRouter);
router.use("/question-banks", questionBanksRouter);
router.use("/questions", questionsRouter);
router.use("/exams", examsRouter);
router.use("/sessions", sessionsRouter);
router.use("/violations", violationsRouter);
router.use("/analytics", analyticsRouter);

export default router;
