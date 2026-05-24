import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import tenantsRouter from "./tenants";
import usersRouter from "./users";
import departmentsRouter from "./departments";
import locationsRouter from "./locations";
import inventoryRouter from "./inventory";
import assetsRouter from "./assets";
import auditsRouter from "./audits";
import approvalsRouter from "./approvals";
import dashboardRouter from "./dashboard";
import searchRouter from "./search";
import reportsRouter from "./reports";
import activityRouter from "./activity";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/tenants", tenantsRouter);
router.use("/users", usersRouter);
router.use("/departments", departmentsRouter);
router.use("/locations", locationsRouter);
router.use("/inventory", inventoryRouter);
router.use("/assets", assetsRouter);
router.use("/audits", auditsRouter);
router.use("/approvals", approvalsRouter);
router.use("/dashboard", dashboardRouter);
router.use("/search", searchRouter);
router.use("/reports", reportsRouter);
router.use("/activity-logs", activityRouter);

export default router;
