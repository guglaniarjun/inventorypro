import { Router } from "express";
import { db, inventoryItemsTable, assetsTable, stockTransactionsTable, departmentsTable, auditsTable, locationsTable } from "@workspace/db";
import { eq, and, count, sql, lte } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function buildFullPath(loc: any): string {
  return [loc.campusName, loc.buildingName, loc.floorName, loc.roomName].filter(Boolean).join(" > ");
}

async function enrichItem(item: any) {
  const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, item.departmentId)).limit(1);
  return { ...item, departmentName: dept?.departmentName ?? "", locationPath: null, isLowStock: item.currentStock <= item.minimumStockLevel };
}

async function enrichAsset(asset: any) {
  const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, asset.departmentId)).limit(1);
  return { ...asset, departmentName: dept?.departmentName ?? "", currentLocationPath: null, purchaseValue: asset.purchaseValue ? Number(asset.purchaseValue) : null };
}

router.get("/inventory", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const conditions: any[] = [eq(inventoryItemsTable.tenantId, user.tenantId!)];
    if (req.query.departmentId) conditions.push(eq(inventoryItemsTable.departmentId, parseInt(String(req.query.departmentId))));
    if (req.query.category) conditions.push(eq(inventoryItemsTable.category, String(req.query.category)));
    if (req.query.itemType) conditions.push(eq(inventoryItemsTable.itemType, String(req.query.itemType)));
    if (req.query.status) conditions.push(eq(inventoryItemsTable.status, String(req.query.status)));

    const items = await db.select().from(inventoryItemsTable).where(and(...conditions)).orderBy(inventoryItemsTable.itemName);
    const data = await Promise.all(items.map(enrichItem));

    const [{ lowStockCount }] = await db.select({ lowStockCount: count() }).from(inventoryItemsTable).where(and(...conditions, eq(inventoryItemsTable.status, "Low Stock")));
    const [{ damagedCount }] = await db.select({ damagedCount: count() }).from(inventoryItemsTable).where(and(...conditions, eq(inventoryItemsTable.status, "Damaged")));

    res.json({
      generatedAt: new Date().toISOString(),
      filters: req.query,
      summary: { totalItems: data.length, totalValue: 0, lowStockCount: Number(lowStockCount), damagedCount: Number(damagedCount) },
      items: data,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/assets", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const conditions: any[] = [eq(assetsTable.tenantId, user.tenantId!)];
    if (req.query.departmentId) conditions.push(eq(assetsTable.departmentId, parseInt(String(req.query.departmentId))));
    if (req.query.category) conditions.push(eq(assetsTable.assetCategory, String(req.query.category)));
    if (req.query.condition) conditions.push(eq(assetsTable.condition, String(req.query.condition)));
    if (req.query.status) conditions.push(eq(assetsTable.status, String(req.query.status)));

    const assets = await db.select().from(assetsTable).where(and(...conditions)).orderBy(assetsTable.assetName);
    const data = await Promise.all(assets.map(enrichAsset));

    const totalValue = data.reduce((sum, a) => sum + (a.purchaseValue ?? 0) * a.quantity, 0);
    const [{ underRepair }] = await db.select({ underRepair: count() }).from(assetsTable).where(and(...conditions, eq(assetsTable.status, "Under Repair")));
    const [{ damaged }] = await db.select({ damaged: count() }).from(assetsTable).where(and(...conditions, eq(assetsTable.condition, "Damaged")));
    const [{ scrap }] = await db.select({ scrap: count() }).from(assetsTable).where(and(...conditions, eq(assetsTable.status, "Discarded")));

    res.json({
      generatedAt: new Date().toISOString(),
      filters: req.query,
      summary: { totalAssets: data.length, totalValue, underRepair: Number(underRepair), damaged: Number(damaged), scrap: Number(scrap) },
      assets: data,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/transactions", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const conditions: any[] = [eq(stockTransactionsTable.tenantId, user.tenantId!)];
    if (req.query.departmentId) conditions.push(eq(stockTransactionsTable.departmentId, parseInt(String(req.query.departmentId))));
    if (req.query.transactionType) conditions.push(eq(stockTransactionsTable.transactionType, String(req.query.transactionType)));

    const txs = await db.select().from(stockTransactionsTable).where(and(...conditions)).orderBy(sql`${stockTransactionsTable.createdAt} DESC`);

    const enriched = txs.map((tx: any) => ({ ...tx, itemName: "", itemCode: "", departmentName: "", enteredByName: "", fromDepartmentName: null, toDepartmentName: null, approvedByName: null }));

    const totalStockIn = txs.filter((t: any) => ["Opening Stock", "Purchase/Stock In", "Return"].includes(t.transactionType)).reduce((s: number, t: any) => s + t.quantity, 0);
    const totalStockOut = txs.filter((t: any) => ["Usage/Stock Out", "Issue to Staff"].includes(t.transactionType)).reduce((s: number, t: any) => s + t.quantity, 0);
    const totalDamage = txs.filter((t: any) => t.transactionType === "Damage").reduce((s: number, t: any) => s + t.quantity, 0);

    res.json({
      generatedAt: new Date().toISOString(),
      filters: req.query,
      summary: { totalTransactions: txs.length, totalStockIn, totalStockOut, totalDamage },
      transactions: enriched,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/low-stock", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const conditions: any[] = [eq(inventoryItemsTable.tenantId, user.tenantId!), eq(inventoryItemsTable.status, "Low Stock")];
    if (req.query.departmentId) conditions.push(eq(inventoryItemsTable.departmentId, parseInt(String(req.query.departmentId))));

    const items = await db.select().from(inventoryItemsTable).where(and(...conditions)).orderBy(inventoryItemsTable.currentStock);
    const data = await Promise.all(items.map(enrichItem));
    res.json({ generatedAt: new Date().toISOString(), totalLowStockItems: data.length, items: data });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/damaged", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const module = String(req.query.module ?? "all");

    let damagedInventoryItems: any[] = [];
    let damagedAssets: any[] = [];

    if (module === "all" || module === "inventory") {
      const conditions: any[] = [eq(inventoryItemsTable.tenantId, user.tenantId!), eq(inventoryItemsTable.status, "Damaged")];
      if (req.query.departmentId) conditions.push(eq(inventoryItemsTable.departmentId, parseInt(String(req.query.departmentId))));
      const items = await db.select().from(inventoryItemsTable).where(and(...conditions));
      damagedInventoryItems = await Promise.all(items.map(enrichItem));
    }

    if (module === "all" || module === "asset") {
      const conditions: any[] = [eq(assetsTable.tenantId, user.tenantId!), eq(assetsTable.condition, "Damaged")];
      if (req.query.departmentId) conditions.push(eq(assetsTable.departmentId, parseInt(String(req.query.departmentId))));
      const assets = await db.select().from(assetsTable).where(and(...conditions));
      damagedAssets = await Promise.all(assets.map(enrichAsset));
    }

    res.json({ generatedAt: new Date().toISOString(), filters: req.query, damagedInventoryItems, damagedAssets });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/audit", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const conditions: any[] = [eq(auditsTable.tenantId, user.tenantId!)];
    if (req.query.departmentId) conditions.push(eq(auditsTable.departmentId, parseInt(String(req.query.departmentId))));

    const audits = await db.select().from(auditsTable).where(and(...conditions)).orderBy(sql`${auditsTable.createdAt} DESC`);
    const data = await Promise.all(audits.map(async (audit) => {
      const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, audit.departmentId)).limit(1);
      return { ...audit, departmentName: dept?.departmentName ?? "", auditorName: "" };
    }));

    const totalShortages = data.reduce((s, a) => s + a.shortageCount, 0);
    const totalExcess = data.reduce((s, a) => s + a.excessCount, 0);
    const totalMissing = data.reduce((s, a) => s + a.missingCount, 0);

    res.json({
      generatedAt: new Date().toISOString(),
      filters: req.query,
      summary: { totalAudits: data.length, totalShortages, totalExcess, totalMissing },
      audits: data,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
