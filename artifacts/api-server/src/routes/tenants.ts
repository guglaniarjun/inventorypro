import { Router } from "express";
import { db, tenantsTable, usersTable, departmentsTable, inventoryItemsTable, assetsTable } from "@workspace/db";
import { eq, count, sql, ilike } from "drizzle-orm";
import { requireAuth, requireRole } from "../middlewares/auth";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const page = parseInt(String(req.query.page ?? "1"));
    const limit = parseInt(String(req.query.limit ?? "20"));
    const offset = (page - 1) * limit;

    const [{ total }] = await db.select({ total: count() }).from(tenantsTable);
    const tenants = await db.select().from(tenantsTable).limit(limit).offset(offset).orderBy(tenantsTable.createdAt);

    const withCounts = await Promise.all(tenants.map(async (t) => {
      const [{ uc }] = await db.select({ uc: count() }).from(usersTable).where(eq(usersTable.tenantId, t.id));
      const [{ dc }] = await db.select({ dc: count() }).from(departmentsTable).where(eq(departmentsTable.tenantId, t.id));
      return { ...t, userCount: Number(uc), departmentCount: Number(dc) };
    }));

    res.json({ data: withCounts, meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) } });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, requireRole("platform_super_admin"), async (req, res) => {
  try {
    const { name, code, address, contactPerson, phone, email, subscriptionPlan } = req.body;
    const [tenant] = await db.insert(tenantsTable).values({ name, code, address, contactPerson, phone, email, subscriptionPlan: subscriptionPlan ?? "basic" }).returning();
    res.status(201).json({ ...tenant, userCount: 0, departmentCount: 0 });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [tenant] = await db.select().from(tenantsTable).where(eq(tenantsTable.id, id)).limit(1);
    if (!tenant) { res.status(404).json({ error: "Not found" }); return; }
    const [{ uc }] = await db.select({ uc: count() }).from(usersTable).where(eq(usersTable.tenantId, id));
    const [{ dc }] = await db.select({ dc: count() }).from(departmentsTable).where(eq(departmentsTable.tenantId, id));
    res.json({ ...tenant, userCount: Number(uc), departmentCount: Number(dc) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", requireAuth, requireRole("platform_super_admin"), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, address, contactPerson, phone, email, subscriptionPlan } = req.body;
    const [tenant] = await db.update(tenantsTable).set({ name, address, contactPerson, phone, email, subscriptionPlan }).where(eq(tenantsTable.id, id)).returning();
    if (!tenant) { res.status(404).json({ error: "Not found" }); return; }
    const [{ uc }] = await db.select({ uc: count() }).from(usersTable).where(eq(usersTable.tenantId, id));
    const [{ dc }] = await db.select({ dc: count() }).from(departmentsTable).where(eq(departmentsTable.tenantId, id));
    res.json({ ...tenant, userCount: Number(uc), departmentCount: Number(dc) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id/status", requireAuth, requireRole("platform_super_admin"), async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { status } = req.body;
    const [tenant] = await db.update(tenantsTable).set({ status }).where(eq(tenantsTable.id, id)).returning();
    if (!tenant) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ ...tenant, userCount: 0, departmentCount: 0 });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
