import { Router } from "express";
import { db, tenantsTable, usersTable, departmentsTable, inventoryItemsTable, assetsTable, stockTransactionsTable, approvalsTable, auditsTable, auditItemsTable } from "@workspace/db";
import { eq, and, count, sql, lte } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/admin", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const tenantId = user.tenantId!;

    const [[{ totalDepts }], [{ totalItems }], [{ totalAssets }], [{ lowStock }], [{ damaged }], [{ underRepair }], [{ scrap }], [{ pendingApprovals }], [{ auditMismatches }]] = await Promise.all([
      db.select({ totalDepts: count() }).from(departmentsTable).where(eq(departmentsTable.tenantId, tenantId)),
      db.select({ totalItems: count() }).from(inventoryItemsTable).where(eq(inventoryItemsTable.tenantId, tenantId)),
      db.select({ totalAssets: count() }).from(assetsTable).where(eq(assetsTable.tenantId, tenantId)),
      db.select({ lowStock: count() }).from(inventoryItemsTable).where(and(eq(inventoryItemsTable.tenantId, tenantId), eq(inventoryItemsTable.status, "Low Stock"))),
      db.select({ damaged: count() }).from(inventoryItemsTable).where(and(eq(inventoryItemsTable.tenantId, tenantId), eq(inventoryItemsTable.status, "Damaged"))),
      db.select({ underRepair: count() }).from(assetsTable).where(and(eq(assetsTable.tenantId, tenantId), eq(assetsTable.status, "Under Repair"))),
      db.select({ scrap: count() }).from(assetsTable).where(and(eq(assetsTable.tenantId, tenantId), eq(assetsTable.status, "Discarded"))),
      db.select({ pendingApprovals: count() }).from(approvalsTable).where(and(eq(approvalsTable.tenantId, tenantId), eq(approvalsTable.status, "Pending"))),
      db.select({ auditMismatches: count() }).from(auditItemsTable).where(sql`${auditItemsTable.difference} != 0`),
    ]);

    const recentTxs = await db.select().from(stockTransactionsTable).where(eq(stockTransactionsTable.tenantId, tenantId)).orderBy(sql`${stockTransactionsTable.createdAt} DESC`).limit(10);

    const depts = await db.select().from(departmentsTable).where(eq(departmentsTable.tenantId, tenantId));
    const inventoryByDept = await Promise.all(depts.slice(0, 10).map(async (d) => {
      const [{ c }] = await db.select({ c: count() }).from(inventoryItemsTable).where(eq(inventoryItemsTable.departmentId, d.id));
      return { label: d.departmentName, value: Number(c) };
    }));
    const assetsByDept = await Promise.all(depts.slice(0, 10).map(async (d) => {
      const [{ c }] = await db.select({ c: count() }).from(assetsTable).where(eq(assetsTable.departmentId, d.id));
      return { label: d.departmentName, value: Number(c) };
    }));

    const conditionGroups = ["Excellent", "Good", "Average", "Repair Needed", "Damaged", "Scrap"];
    const assetConditionSummary = await Promise.all(conditionGroups.map(async (cond) => {
      const [{ c }] = await db.select({ c: count() }).from(assetsTable).where(and(eq(assetsTable.tenantId, tenantId), eq(assetsTable.condition, cond)));
      return { label: cond, value: Number(c) };
    }));

    const txsForUser = recentTxs.map((tx: any) => ({
      ...tx,
      itemName: "",
      itemCode: "",
      departmentName: "",
      enteredByName: "",
      fromDepartmentName: null,
      toDepartmentName: null,
      approvedByName: null,
    }));

    res.json({
      totalDepartments: Number(totalDepts),
      totalInventoryItems: Number(totalItems),
      totalAssets: Number(totalAssets),
      lowStockItems: Number(lowStock),
      damagedItems: Number(damaged),
      assetsUnderRepair: Number(underRepair),
      scrapItems: Number(scrap),
      pendingApprovals: Number(pendingApprovals),
      auditMismatches: Number(auditMismatches),
      recentTransactions: txsForUser,
      inventoryByDepartment: inventoryByDept,
      assetsByDepartment: assetsByDept,
      assetConditionSummary,
      monthlyUsageTrend: [],
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/department/:id", requireAuth, async (req, res) => {
  try {
    const deptId = parseInt(req.params.id);
    const [dept] = await db.select().from(departmentsTable).where(eq(departmentsTable.id, deptId)).limit(1);
    if (!dept) { res.status(404).json({ error: "Not found" }); return; }

    const [[{ totalItems }], [{ totalAssets }], [{ lowStock }], [{ damaged }]] = await Promise.all([
      db.select({ totalItems: count() }).from(inventoryItemsTable).where(eq(inventoryItemsTable.departmentId, deptId)),
      db.select({ totalAssets: count() }).from(assetsTable).where(eq(assetsTable.departmentId, deptId)),
      db.select({ lowStock: count() }).from(inventoryItemsTable).where(and(eq(inventoryItemsTable.departmentId, deptId), eq(inventoryItemsTable.status, "Low Stock"))),
      db.select({ damaged: count() }).from(inventoryItemsTable).where(and(eq(inventoryItemsTable.departmentId, deptId), eq(inventoryItemsTable.status, "Damaged"))),
    ]);

    const recentlyUsed = await db.select().from(inventoryItemsTable).where(eq(inventoryItemsTable.departmentId, deptId)).orderBy(sql`${inventoryItemsTable.updatedAt} DESC`).limit(5);

    res.json({
      departmentId: deptId,
      departmentName: dept.departmentName,
      totalItems: Number(totalItems),
      totalAssets: Number(totalAssets),
      lowStockItems: Number(lowStock),
      damagedItems: Number(damaged),
      recentlyUsed: recentlyUsed.map(i => ({ ...i, departmentName: dept.departmentName, locationPath: null, isLowStock: i.currentStock <= i.minimumStockLevel })),
      pendingAudit: 0,
      pendingApprovals: 0,
      topItems: [],
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/platform", requireAuth, async (req, res) => {
  try {
    const [[{ totalTenants }], [{ activeTenants }], [{ suspendedTenants }], [{ totalUsers }], [{ totalItems }], [{ totalAssets }]] = await Promise.all([
      db.select({ totalTenants: count() }).from(tenantsTable),
      db.select({ activeTenants: count() }).from(tenantsTable).where(eq(tenantsTable.status, "active")),
      db.select({ suspendedTenants: count() }).from(tenantsTable).where(eq(tenantsTable.status, "suspended")),
      db.select({ totalUsers: count() }).from(usersTable),
      db.select({ totalItems: count() }).from(inventoryItemsTable),
      db.select({ totalAssets: count() }).from(assetsTable),
    ]);

    const tenants = await db.select().from(tenantsTable).orderBy(tenantsTable.createdAt).limit(20);
    const tenantSummaries = await Promise.all(tenants.map(async (t) => {
      const [{ uc }] = await db.select({ uc: count() }).from(usersTable).where(eq(usersTable.tenantId, t.id));
      const [{ dc }] = await db.select({ dc: count() }).from(departmentsTable).where(eq(departmentsTable.tenantId, t.id));
      return { ...t, userCount: Number(uc), departmentCount: Number(dc) };
    }));

    res.json({
      totalTenants: Number(totalTenants),
      activeTenants: Number(activeTenants),
      suspendedTenants: Number(suspendedTenants),
      totalUsers: Number(totalUsers),
      totalInventoryItems: Number(totalItems),
      totalAssets: Number(totalAssets),
      tenantSummaries,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
