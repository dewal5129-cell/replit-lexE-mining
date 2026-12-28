import { Router } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import clientsRouter from "./clients";
import teamRouter from "./team";
import mattersRouter from "./matters";
import tasksRouter from "./tasks";
import filingsRouter from "./filings";
import documentsRouter from "./documents";
import milestonesRouter from "./milestones";
import activityRouter from "./activity";
import dashboardRouter from "./dashboard";

const router = Router();

router.use(healthRouter);
// Every router after this one needs a signed-in user.
router.use(authRouter);
router.use(clientsRouter);
router.use(teamRouter);
router.use(mattersRouter);
router.use(tasksRouter);
router.use(filingsRouter);
router.use(documentsRouter);
router.use(milestonesRouter);
router.use(activityRouter);
router.use(dashboardRouter);

export default router;
