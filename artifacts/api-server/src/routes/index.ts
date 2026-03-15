import { Router, type IRouter } from "express";
import healthRouter from "./health";
import goalsRouter from "./goals";

const router: IRouter = Router();

router.use(healthRouter);
router.use(goalsRouter);

export default router;
