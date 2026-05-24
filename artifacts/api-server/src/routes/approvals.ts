import { Router } from "express";
import { db, approvalsTable, usersTable } from "@workspace/db";
import { eq, and, count, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

async function enrichApproval(approval: any) {
  const [requestedByUser] = await db.select({ fullName: usersTable.fullName }).from(usersTable).where(eq(usersTable.id, approval.requestedBy)).limit(1);
  let processedByName: string | null = null;
  if (approval.processedBy) {
    const [processedByUser] = await db.select({ fullName: usersTable.fullName }).from(usersTable).where(eq(usersTable.id, approval.processedBy)).limit(1);
    processedByName = processedByUser?.fullName ?? null;
  }
  return { ...approval, requestedByName: requestedByUser?.fullName ?? "", processedByName };
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const page = parseInt(String(req.query.page ?? "1"));
    const limit = parseInt(String(req.query.limit ?? "20"));
    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (user.tenantId) conditions.push(eq(approvalsTable.tenantId, user.tenantId));
    if (req.query.status) conditions.push(eq(approvalsTable.status, String(req.query.status)));
    if (req.query.module) conditions.push(eq(approvalsTable.module, String(req.query.module)));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const [{ total }] = await db.select({ total: count() }).from(approvalsTable).where(whereClause);
    const approvals = await db.select().from(approvalsTable).where(whereClause).limit(limit).offset(offset).orderBy(sql`${approvalsTable.requestedAt} DESC`);
    const data = await Promise.all(approvals.map(enrichApproval));
    res.json({ data, meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) } });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const id = parseInt(req.params.id);
    const { status, remarks } = req.body;
    const [approval] = await db.update(approvalsTable).set({ status, remarks, processedBy: user.id, processedAt: new Date() }).where(eq(approvalsTable.id, id)).returning();
    if (!approval) { res.status(404).json({ error: "Not found" }); return; }
    res.json(await enrichApproval(approval));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
