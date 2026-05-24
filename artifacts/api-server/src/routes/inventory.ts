import { Router } from "express";
import { db, inventoryItemsTable, departmentsTable, locationsTable, stockTransactionsTable, usersTable } from "@workspace/db";
import { eq, and, count, sql, ilike, lte } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function buildFullPath(loc: any): string {
  const parts = [loc.campusName, loc.buildingName, loc.floorName, loc.roomName, loc.rackNo, loc.shelfNo, loc.binNo].filter(Boolean);
  return parts.join(" > ");
}

async function enrichItem(item: any) {
  let departmentName = "";
  let locationPath: string | null = null;
  const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, item.departmentId)).limit(1);
  departmentName = dept?.departmentName ?? "";
  if (item.locationId) {
    const [loc] = await db.select().from(locationsTable).where(eq(locationsTable.id, item.locationId)).limit(1);
    if (loc) locationPath = buildFullPath(loc);
  }
  const isLowStock = item.currentStock <= item.minimumStockLevel;
  return { ...item, departmentName, locationPath, isLowStock };
}

router.get("/items/categories", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const conditions: any[] = [];
    if (user.tenantId) conditions.push(eq(inventoryItemsTable.tenantId, user.tenantId));
    const rows = await db
      .selectDistinct({ category: inventoryItemsTable.category })
      .from(inventoryItemsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(inventoryItemsTable.category);
    res.json({ data: rows.map(r => r.category).filter(Boolean) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/items", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const page = parseInt(String(req.query.page ?? "1"));
    const limit = parseInt(String(req.query.limit ?? "20"));
    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (user.tenantId) conditions.push(eq(inventoryItemsTable.tenantId, user.tenantId));
    if (req.query.departmentId) conditions.push(eq(inventoryItemsTable.departmentId, parseInt(String(req.query.departmentId))));
    if (req.query.category) conditions.push(eq(inventoryItemsTable.category, String(req.query.category)));
    if (req.query.itemType) conditions.push(eq(inventoryItemsTable.itemType, String(req.query.itemType)));
    if (req.query.status) conditions.push(eq(inventoryItemsTable.status, String(req.query.status)));
    if (req.query.search) conditions.push(ilike(inventoryItemsTable.itemName, `%${req.query.search}%`));
    if (req.query.lowStock === "true") conditions.push(sql`${inventoryItemsTable.currentStock} <= ${inventoryItemsTable.minimumStockLevel}`);

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const [{ total }] = await db.select({ total: count() }).from(inventoryItemsTable).where(whereClause);
    const items = await db.select().from(inventoryItemsTable).where(whereClause).limit(limit).offset(offset).orderBy(inventoryItemsTable.itemName);
    const data = await Promise.all(items.map(enrichItem));

    res.json({ data, meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) } });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/items", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const { departmentId, itemName, itemCode, category, itemType, description, usedFor, unit, openingStock, minimumStockLevel, reorderLevel, locationId, rackNo, shelfNo, remarks, itemPhoto } = req.body;
    const [item] = await db.insert(inventoryItemsTable).values({
      tenantId: user.tenantId!,
      departmentId,
      itemName, itemCode, category, itemType: itemType ?? "Consumable",
      description, usedFor, unit: unit ?? "Nos",
      openingStock: openingStock ?? 0,
      currentStock: openingStock ?? 0,
      minimumStockLevel: minimumStockLevel ?? 0,
      reorderLevel: reorderLevel ?? 0,
      locationId: locationId ?? null,
      rackNo, shelfNo, remarks,
      itemPhoto: itemPhoto ?? null,
      createdBy: user.id,
    }).returning();
    res.status(201).json(await enrichItem(item));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/items/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [item] = await db.select().from(inventoryItemsTable).where(eq(inventoryItemsTable.id, id)).limit(1);
    if (!item) { res.status(404).json({ error: "Not found" }); return; }
    const enriched = await enrichItem(item);
    const txs = await db.select().from(stockTransactionsTable).where(eq(stockTransactionsTable.itemId, id)).orderBy(sql`created_at DESC`).limit(20);
    res.json({ ...enriched, recentTransactions: txs });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/items/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { itemName, category, itemType, description, usedFor, unit, minimumStockLevel, reorderLevel, locationId, rackNo, shelfNo, status, remarks, itemPhoto } = req.body;
    const [item] = await db.update(inventoryItemsTable).set({ itemName, category, itemType, description, usedFor, unit, minimumStockLevel, reorderLevel, locationId, rackNo, shelfNo, status, remarks, itemPhoto }).where(eq(inventoryItemsTable.id, id)).returning();
    if (!item) { res.status(404).json({ error: "Not found" }); return; }
    res.json(await enrichItem(item));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/items/:id", requireAuth, async (req, res) => {
  try {
    await db.update(inventoryItemsTable).set({ status: "Inactive" }).where(eq(inventoryItemsTable.id, parseInt(req.params.id)));
    res.json({ message: "Item deactivated" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/transactions", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const page = parseInt(String(req.query.page ?? "1"));
    const limit = parseInt(String(req.query.limit ?? "20"));
    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (user.tenantId) conditions.push(eq(stockTransactionsTable.tenantId, user.tenantId));
    if (req.query.itemId) conditions.push(eq(stockTransactionsTable.itemId, parseInt(String(req.query.itemId))));
    if (req.query.departmentId) conditions.push(eq(stockTransactionsTable.departmentId, parseInt(String(req.query.departmentId))));
    if (req.query.transactionType) conditions.push(eq(stockTransactionsTable.transactionType, String(req.query.transactionType)));
    if (req.query.approvalStatus) conditions.push(eq(stockTransactionsTable.approvalStatus, String(req.query.approvalStatus)));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const [{ total }] = await db.select({ total: count() }).from(stockTransactionsTable).where(whereClause);
    const txs = await db.select().from(stockTransactionsTable).where(whereClause).limit(limit).offset(offset).orderBy(sql`${stockTransactionsTable.createdAt} DESC`);

    const enriched = await Promise.all(txs.map(async (tx) => {
      const [item] = await db.select({ itemName: inventoryItemsTable.itemName, itemCode: inventoryItemsTable.itemCode }).from(inventoryItemsTable).where(eq(inventoryItemsTable.id, tx.itemId)).limit(1);
      const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, tx.departmentId)).limit(1);
      const [enteredByUser] = await db.select({ fullName: usersTable.fullName }).from(usersTable).where(eq(usersTable.id, tx.enteredBy)).limit(1);
      return {
        ...tx,
        itemName: item?.itemName ?? "",
        itemCode: item?.itemCode ?? "",
        departmentName: dept?.departmentName ?? "",
        enteredByName: enteredByUser?.fullName ?? "",
        fromDepartmentName: null,
        toDepartmentName: null,
        approvedByName: null,
      };
    }));

    res.json({ data: enriched, meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) } });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/transactions", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const { itemId, transactionType, quantity, fromDepartmentId, toDepartmentId, fromLocationId, toLocationId, transactionDate, remarks } = req.body;

    const [item] = await db.select().from(inventoryItemsTable).where(eq(inventoryItemsTable.id, itemId)).limit(1);
    if (!item) { res.status(404).json({ error: "Item not found" }); return; }

    const isStockIn = ["Opening Stock", "Purchase/Stock In", "Return", "Transfer"].includes(transactionType);
    const isStockOut = ["Usage/Stock Out", "Issue to Staff", "Damage", "Discard/Scrap"].includes(transactionType);

    const beforeStock = item.currentStock;
    let afterStock = beforeStock;
    if (isStockIn) afterStock = beforeStock + quantity;
    if (isStockOut) afterStock = Math.max(0, beforeStock - quantity);

    const needsApproval = ["Discard/Scrap", "Transfer"].includes(transactionType) && quantity > 10;
    const approvalStatus = needsApproval ? "Pending" : "Not Required";

    const [tx] = await db.insert(stockTransactionsTable).values({
      tenantId: user.tenantId!,
      itemId, departmentId: item.departmentId,
      transactionType, quantity, beforeStock, afterStock,
      fromDepartmentId: fromDepartmentId ?? null,
      toDepartmentId: toDepartmentId ?? null,
      fromLocationId: fromLocationId ?? null,
      toLocationId: toLocationId ?? null,
      transactionDate, remarks, enteredBy: user.id,
      approvalStatus,
    }).returning();

    if (!needsApproval) {
      await db.update(inventoryItemsTable).set({
        currentStock: afterStock,
        status: afterStock <= item.minimumStockLevel ? "Low Stock" : (afterStock === 0 ? "Damaged" : "Active"),
      }).where(eq(inventoryItemsTable.id, itemId));
    }

    const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, item.departmentId)).limit(1);

    res.status(201).json({
      ...tx,
      itemName: item.itemName,
      itemCode: item.itemCode,
      departmentName: dept?.departmentName ?? "",
      enteredByName: user.fullName,
      fromDepartmentName: null,
      toDepartmentName: null,
      approvedByName: null,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/transactions/:id", requireAuth, async (req, res) => {
  try {
    const [tx] = await db.select().from(stockTransactionsTable).where(eq(stockTransactionsTable.id, parseInt(req.params.id))).limit(1);
    if (!tx) { res.status(404).json({ error: "Not found" }); return; }
    const [item] = await db.select({ itemName: inventoryItemsTable.itemName, itemCode: inventoryItemsTable.itemCode }).from(inventoryItemsTable).where(eq(inventoryItemsTable.id, tx.itemId)).limit(1);
    const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, tx.departmentId)).limit(1);
    const [enteredByUser] = await db.select({ fullName: usersTable.fullName }).from(usersTable).where(eq(usersTable.id, tx.enteredBy)).limit(1);
    res.json({ ...tx, itemName: item?.itemName ?? "", itemCode: item?.itemCode ?? "", departmentName: dept?.departmentName ?? "", enteredByName: enteredByUser?.fullName ?? "", fromDepartmentName: null, toDepartmentName: null, approvedByName: null });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
