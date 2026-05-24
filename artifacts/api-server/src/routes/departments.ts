import { Router } from "express";
import { db, departmentsTable, inventoryItemsTable, assetsTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const page = parseInt(String(req.query.page ?? "1"));
    const limit = parseInt(String(req.query.limit ?? "50"));
    const offset = (page - 1) * limit;

    const conditions = [];
    if (user.role !== "platform_super_admin" && user.tenantId) {
      conditions.push(eq(departmentsTable.tenantId, user.tenantId));
    }
    if (req.query.status) conditions.push(eq(departmentsTable.status, String(req.query.status)));

    const whereClause = conditions.length > 0 ? and(...conditions as any) : undefined;
    const [{ total }] = await db.select({ total: count() }).from(departmentsTable).where(whereClause);
    const depts = await db.select().from(departmentsTable).where(whereClause).limit(limit).offset(offset).orderBy(departmentsTable.departmentName);

    const withCounts = await Promise.all(depts.map(async (d) => {
      const [{ ic }] = await db.select({ ic: count() }).from(inventoryItemsTable).where(eq(inventoryItemsTable.departmentId, d.id));
      const [{ ac }] = await db.select({ ac: count() }).from(assetsTable).where(eq(assetsTable.departmentId, d.id));
      return { ...d, itemCount: Number(ic), assetCount: Number(ac) };
    }));

    res.json({ data: withCounts, meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) } });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const tenantId = user.tenantId!;
    const { departmentName, departmentCode, inchargeName, location, phone } = req.body;
    const [dept] = await db.insert(departmentsTable).values({ tenantId, departmentName, departmentCode, inchargeName, location, phone }).returning();
    res.status(201).json({ ...dept, itemCount: 0, assetCount: 0 });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [dept] = await db.select().from(departmentsTable).where(eq(departmentsTable.id, id)).limit(1);
    if (!dept) { res.status(404).json({ error: "Not found" }); return; }
    const [{ ic }] = await db.select({ ic: count() }).from(inventoryItemsTable).where(eq(inventoryItemsTable.departmentId, id));
    const [{ ac }] = await db.select({ ac: count() }).from(assetsTable).where(eq(assetsTable.departmentId, id));
    res.json({ ...dept, itemCount: Number(ic), assetCount: Number(ac) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { departmentName, departmentCode, inchargeName, location, phone, status } = req.body;
    const [dept] = await db.update(departmentsTable).set({ departmentName, departmentCode, inchargeName, location, phone, status }).where(eq(departmentsTable.id, id)).returning();
    if (!dept) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ ...dept, itemCount: 0, assetCount: 0 });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.update(departmentsTable).set({ status: "inactive" }).where(eq(departmentsTable.id, id));
    res.json({ message: "Department deactivated" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
