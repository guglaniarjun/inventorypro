import { Router } from "express";
import { db, activityLogsTable } from "@workspace/db";
import { eq, and, count, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const page = parseInt(String(req.query.page ?? "1"));
    const limit = parseInt(String(req.query.limit ?? "20"));
    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (user.tenantId) conditions.push(eq(activityLogsTable.tenantId, user.tenantId));
    if (req.query.userId) conditions.push(eq(activityLogsTable.userId, parseInt(String(req.query.userId))));
    if (req.query.module) conditions.push(eq(activityLogsTable.module, String(req.query.module)));
    if (req.query.actionType) conditions.push(eq(activityLogsTable.actionType, String(req.query.actionType)));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const [{ total }] = await db.select({ total: count() }).from(activityLogsTable).where(whereClause);
    const logs = await db.select().from(activityLogsTable).where(whereClause).limit(limit).offset(offset).orderBy(sql`${activityLogsTable.timestamp} DESC`);
    res.json({ data: logs, meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) } });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
