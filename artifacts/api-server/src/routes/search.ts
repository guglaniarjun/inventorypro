import { Router } from "express";
import { db, inventoryItemsTable, assetsTable, departmentsTable, locationsTable } from "@workspace/db";
import { eq, and, or, ilike, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const q = String(req.query.q ?? "");
    const type = String(req.query.type ?? "all");
    const limit = parseInt(String(req.query.limit ?? "20"));

    if (!q || q.length < 2) {
      res.json({ query: q, total: 0, results: [] });
      return;
    }

    const results: any[] = [];
    const tenantFilter = user.tenantId ? eq(inventoryItemsTable.tenantId, user.tenantId) : sql`1=1`;

    if (type === "all" || type === "item") {
      const items = await db.select().from(inventoryItemsTable)
        .where(and(
          user.tenantId ? eq(inventoryItemsTable.tenantId, user.tenantId) : sql`1=1`,
          or(ilike(inventoryItemsTable.itemName, `%${q}%`), ilike(inventoryItemsTable.itemCode, `%${q}%`), ilike(inventoryItemsTable.category, `%${q}%`))
        )).limit(limit);

      for (const item of items) {
        const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, item.departmentId)).limit(1);
        results.push({
          id: item.id, type: "item",
          name: item.itemName, code: item.itemCode,
          department: dept?.departmentName ?? null,
          location: null, status: item.status, condition: null,
          currentStock: item.currentStock, assignedPerson: null,
        });
      }
    }

    if (type === "all" || type === "asset") {
      const assets = await db.select().from(assetsTable)
        .where(and(
          user.tenantId ? eq(assetsTable.tenantId, user.tenantId) : sql`1=1`,
          or(ilike(assetsTable.assetName, `%${q}%`), ilike(assetsTable.assetCode, `%${q}%`), ilike(assetsTable.assetCategory, `%${q}%`))
        )).limit(limit);

      for (const asset of assets) {
        const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, asset.departmentId)).limit(1);
        results.push({
          id: asset.id, type: "asset",
          name: asset.assetName, code: asset.assetCode,
          department: dept?.departmentName ?? null,
          location: null, status: asset.status, condition: asset.condition,
          currentStock: null, assignedPerson: asset.assignedToPersonName ?? null,
        });
      }
    }

    if (type === "all" || type === "department") {
      const depts = await db.select().from(departmentsTable)
        .where(and(
          user.tenantId ? eq(departmentsTable.tenantId, user.tenantId) : sql`1=1`,
          or(ilike(departmentsTable.departmentName, `%${q}%`), ilike(departmentsTable.departmentCode, `%${q}%`))
        )).limit(10);

      for (const dept of depts) {
        results.push({ id: dept.id, type: "department", name: dept.departmentName, code: dept.departmentCode, department: null, location: null, status: dept.status, condition: null, currentStock: null, assignedPerson: null });
      }
    }

    if (type === "all" || type === "location") {
      const locs = await db.select().from(locationsTable)
        .where(and(
          user.tenantId ? eq(locationsTable.tenantId, user.tenantId) : sql`1=1`,
          or(ilike(locationsTable.campusName, `%${q}%`), ilike(locationsTable.roomName!, `%${q}%`))
        )).limit(10);

      for (const loc of locs) {
        const parts = [loc.campusName, loc.buildingName, loc.floorName, loc.roomName].filter(Boolean).join(" > ");
        results.push({ id: loc.id, type: "location", name: parts, code: null, department: null, location: parts, status: loc.status, condition: null, currentStock: null, assignedPerson: null });
      }
    }

    res.json({ query: q, total: results.length, results: results.slice(0, limit) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
