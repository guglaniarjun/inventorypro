import { Router } from "express";
import { db, auditsTable, auditItemsTable, departmentsTable, usersTable } from "@workspace/db";
import { eq, and, count, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

async function enrichAudit(audit: any) {
  const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, audit.departmentId)).limit(1);
  const [auditor] = await db.select({ fullName: usersTable.fullName }).from(usersTable).where(eq(usersTable.id, audit.auditorId)).limit(1);
  return { ...audit, departmentName: dept?.departmentName ?? "", auditorName: auditor?.fullName ?? "" };
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const page = parseInt(String(req.query.page ?? "1"));
    const limit = parseInt(String(req.query.limit ?? "20"));
    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (user.tenantId) conditions.push(eq(auditsTable.tenantId, user.tenantId));
    if (req.query.auditType) conditions.push(eq(auditsTable.auditType, String(req.query.auditType)));
    if (req.query.departmentId) conditions.push(eq(auditsTable.departmentId, parseInt(String(req.query.departmentId))));
    if (req.query.status) conditions.push(eq(auditsTable.status, String(req.query.status)));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const [{ total }] = await db.select({ total: count() }).from(auditsTable).where(whereClause);
    const audits = await db.select().from(auditsTable).where(whereClause).limit(limit).offset(offset).orderBy(sql`${auditsTable.createdAt} DESC`);
    const data = await Promise.all(audits.map(enrichAudit));
    res.json({ data, meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) } });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const { auditType, departmentId, auditTitle, auditDate, remarks } = req.body;
    const [audit] = await db.insert(auditsTable).values({ tenantId: user.tenantId!, auditType, departmentId, auditTitle, auditDate, auditorId: user.id, remarks }).returning();
    res.status(201).json(await enrichAudit(audit));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [audit] = await db.select().from(auditsTable).where(eq(auditsTable.id, id)).limit(1);
    if (!audit) { res.status(404).json({ error: "Not found" }); return; }
    const enriched = await enrichAudit(audit);
    const items = await db.select().from(auditItemsTable).where(eq(auditItemsTable.auditId, id));
    res.json({ ...enriched, items });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status, remarks } = req.body;
    const completedAt = status === "Completed" ? new Date() : undefined;
    const [audit] = await db.update(auditsTable).set({ status, remarks, ...(completedAt ? { completedAt } : {}) }).where(eq(auditsTable.id, id)).returning();
    if (!audit) { res.status(404).json({ error: "Not found" }); return; }
    res.json(await enrichAudit(audit));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id/items", requireAuth, async (req, res) => {
  try {
    const items = await db.select().from(auditItemsTable).where(eq(auditItemsTable.auditId, parseInt(req.params.id)));
    res.json(items);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:id/items", requireAuth, async (req, res) => {
  try {
    const auditId = parseInt(req.params.id);
    const { referenceId, expectedQuantity, physicalQuantity, expectedLocation, actualLocation, conditionFound, damageStatus, remarks } = req.body;
    const difference = physicalQuantity - expectedQuantity;
    const [item] = await db.insert(auditItemsTable).values({
      auditId, referenceId,
      referenceName: req.body.referenceName ?? "",
      referenceCode: req.body.referenceCode ?? "",
      expectedQuantity, physicalQuantity, difference,
      expectedLocation: expectedLocation ?? null,
      actualLocation: actualLocation ?? null,
      conditionFound: conditionFound ?? null,
      damageStatus: damageStatus ?? null,
      remarks: remarks ?? null,
    }).returning();

    const shortageCount = difference < 0 ? 1 : 0;
    const excessCount = difference > 0 ? 1 : 0;
    await db.execute(sql`UPDATE audits SET total_items = total_items + 1, shortage_count = shortage_count + ${shortageCount}, excess_count = excess_count + ${excessCount} WHERE id = ${auditId}`);

    res.status(201).json(item);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
