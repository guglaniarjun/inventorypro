import { Router } from "express";
import { db, assetsTable, departmentsTable, locationsTable, assetMovementsTable, usersTable } from "@workspace/db";
import { eq, and, count, sql, ilike } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function buildFullPath(loc: any): string {
  const parts = [loc.campusName, loc.buildingName, loc.floorName, loc.roomName, loc.rackNo, loc.shelfNo, loc.binNo].filter(Boolean);
  return parts.join(" > ");
}

async function enrichAsset(asset: any) {
  const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, asset.departmentId)).limit(1);
  let currentLocationPath: string | null = null;
  if (asset.currentLocationId) {
    const [loc] = await db.select().from(locationsTable).where(eq(locationsTable.id, asset.currentLocationId)).limit(1);
    if (loc) currentLocationPath = buildFullPath(loc);
  }
  return {
    ...asset,
    departmentName: dept?.departmentName ?? "",
    currentLocationPath,
    purchaseValue: asset.purchaseValue ? Number(asset.purchaseValue) : null,
  };
}

router.get("/categories", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const conditions: any[] = [];
    if (user.tenantId) conditions.push(eq(assetsTable.tenantId, user.tenantId));
    const rows = await db
      .selectDistinct({ assetCategory: assetsTable.assetCategory })
      .from(assetsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(assetsTable.assetCategory);
    res.json({ data: rows.map(r => r.assetCategory).filter(Boolean) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/movements", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const page = parseInt(String(req.query.page ?? "1"));
    const limit = parseInt(String(req.query.limit ?? "20"));
    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (user.tenantId) conditions.push(eq(assetMovementsTable.tenantId, user.tenantId));
    if (req.query.assetId) conditions.push(eq(assetMovementsTable.assetId, parseInt(String(req.query.assetId))));
    if (req.query.movementType) conditions.push(eq(assetMovementsTable.movementType, String(req.query.movementType)));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const [{ total }] = await db.select({ total: count() }).from(assetMovementsTable).where(whereClause);
    const movements = await db.select().from(assetMovementsTable).where(whereClause).limit(limit).offset(offset).orderBy(sql`${assetMovementsTable.createdAt} DESC`);

    const enriched = await Promise.all(movements.map(async (m) => {
      const [asset] = await db.select({ assetName: assetsTable.assetName, assetCode: assetsTable.assetCode }).from(assetsTable).where(eq(assetsTable.id, m.assetId)).limit(1);
      const [movedByUser] = await db.select({ fullName: usersTable.fullName }).from(usersTable).where(eq(usersTable.id, m.movedBy)).limit(1);
      return {
        ...m,
        assetName: asset?.assetName ?? "",
        assetCode: asset?.assetCode ?? "",
        movedByName: movedByUser?.fullName ?? "",
        fromDepartmentName: null,
        toDepartmentName: null,
        fromLocationPath: null,
        toLocationPath: null,
        approvedByName: null,
      };
    }));

    res.json({ data: enriched, meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) } });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/movements", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const { assetId, movementType, quantity, fromDepartmentId, toDepartmentId, fromLocationId, toLocationId, fromPerson, toPerson, movementDate, remarks } = req.body;

    const needsApproval = ["Transfer department", "Scrap/discard"].includes(movementType);
    const [movement] = await db.insert(assetMovementsTable).values({
      tenantId: user.tenantId!,
      assetId, movementType,
      quantity: quantity ?? 1,
      fromDepartmentId: fromDepartmentId ?? null,
      toDepartmentId: toDepartmentId ?? null,
      fromLocationId: fromLocationId ?? null,
      toLocationId: toLocationId ?? null,
      fromPerson: fromPerson ?? null,
      toPerson: toPerson ?? null,
      movementDate, movedBy: user.id,
      approvalStatus: needsApproval ? "Pending" : "Not Required",
      remarks,
    }).returning();

    if (!needsApproval && toDepartmentId) {
      await db.update(assetsTable).set({ departmentId: toDepartmentId, currentLocationId: toLocationId ?? null }).where(eq(assetsTable.id, assetId));
    }

    const [asset] = await db.select({ assetName: assetsTable.assetName, assetCode: assetsTable.assetCode }).from(assetsTable).where(eq(assetsTable.id, assetId)).limit(1);
    res.status(201).json({ ...movement, assetName: asset?.assetName ?? "", assetCode: asset?.assetCode ?? "", movedByName: user.fullName, fromDepartmentName: null, toDepartmentName: null, fromLocationPath: null, toLocationPath: null, approvedByName: null });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/movements/:id", requireAuth, async (req, res) => {
  try {
    const [movement] = await db.select().from(assetMovementsTable).where(eq(assetMovementsTable.id, parseInt(req.params.id))).limit(1);
    if (!movement) { res.status(404).json({ error: "Not found" }); return; }
    const [asset] = await db.select({ assetName: assetsTable.assetName, assetCode: assetsTable.assetCode }).from(assetsTable).where(eq(assetsTable.id, movement.assetId)).limit(1);
    const [movedByUser] = await db.select({ fullName: usersTable.fullName }).from(usersTable).where(eq(usersTable.id, movement.movedBy)).limit(1);
    res.json({ ...movement, assetName: asset?.assetName ?? "", assetCode: asset?.assetCode ?? "", movedByName: movedByUser?.fullName ?? "", fromDepartmentName: null, toDepartmentName: null, fromLocationPath: null, toLocationPath: null, approvedByName: null });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const page = parseInt(String(req.query.page ?? "1"));
    const limit = parseInt(String(req.query.limit ?? "20"));
    const offset = (page - 1) * limit;

    const conditions: any[] = [];
    if (user.tenantId) conditions.push(eq(assetsTable.tenantId, user.tenantId));
    if (req.query.departmentId) conditions.push(eq(assetsTable.departmentId, parseInt(String(req.query.departmentId))));
    if (req.query.category) conditions.push(eq(assetsTable.assetCategory, String(req.query.category)));
    if (req.query.condition) conditions.push(eq(assetsTable.condition, String(req.query.condition)));
    if (req.query.status) conditions.push(eq(assetsTable.status, String(req.query.status)));
    if (req.query.locationId) conditions.push(eq(assetsTable.currentLocationId, parseInt(String(req.query.locationId))));
    if (req.query.search) conditions.push(ilike(assetsTable.assetName, `%${req.query.search}%`));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const [{ total }] = await db.select({ total: count() }).from(assetsTable).where(whereClause);
    const assets = await db.select().from(assetsTable).where(whereClause).limit(limit).offset(offset).orderBy(assetsTable.assetName);
    const data = await Promise.all(assets.map(enrichAsset));
    res.json({ data, meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) } });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const { assetName, assetCode, assetCategory, departmentId, currentLocationId, assignedToPersonName, quantity, isBulkAsset, purchaseDate, purchaseValue, vendorName, invoiceNumber, warrantyStartDate, warrantyEndDate, amcDetails, condition, remarks, assetPhoto } = req.body;
    const [asset] = await db.insert(assetsTable).values({
      tenantId: user.tenantId!, assetName, assetCode, assetCategory,
      departmentId, currentLocationId: currentLocationId ?? null,
      assignedToPersonName: assignedToPersonName ?? null,
      quantity: quantity ?? 1, isBulkAsset: isBulkAsset ?? false,
      purchaseDate: purchaseDate || null,
      purchaseValue: purchaseValue || null,
      vendorName: vendorName || null, invoiceNumber: invoiceNumber || null,
      warrantyStartDate: warrantyStartDate || null, warrantyEndDate: warrantyEndDate || null,
      amcDetails: amcDetails ?? null, condition: condition ?? "Good",
      remarks: remarks ?? null, assetPhoto: assetPhoto ?? null, createdBy: user.id,
    }).returning();
    res.status(201).json(await enrichAsset(asset));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [asset] = await db.select().from(assetsTable).where(eq(assetsTable.id, id)).limit(1);
    if (!asset) { res.status(404).json({ error: "Not found" }); return; }
    const enriched = await enrichAsset(asset);
    const movements = await db.select().from(assetMovementsTable).where(eq(assetMovementsTable.assetId, id)).orderBy(sql`${assetMovementsTable.createdAt} DESC`).limit(20);
    const movementHistory = await Promise.all(movements.map(async (m) => {
      const [movedByUser] = await db.select({ fullName: usersTable.fullName }).from(usersTable).where(eq(usersTable.id, m.movedBy)).limit(1);
      return { ...m, assetName: asset.assetName, assetCode: asset.assetCode, movedByName: movedByUser?.fullName ?? "", fromDepartmentName: null, toDepartmentName: null, fromLocationPath: null, toLocationPath: null, approvedByName: null };
    }));
    res.json({ ...enriched, movementHistory });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { assetName, assetCategory, departmentId, currentLocationId, assignedToPersonName, purchaseValue, vendorName, warrantyEndDate, amcDetails, condition, status, remarks, assetPhoto } = req.body;
    const [asset] = await db.update(assetsTable).set({ assetName, assetCategory, departmentId, currentLocationId, assignedToPersonName, purchaseValue, vendorName, warrantyEndDate, amcDetails, condition, status, remarks, assetPhoto }).where(eq(assetsTable.id, id)).returning();
    if (!asset) { res.status(404).json({ error: "Not found" }); return; }
    res.json(await enrichAsset(asset));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    await db.update(assetsTable).set({ status: "Discarded" }).where(eq(assetsTable.id, parseInt(req.params.id)));
    res.json({ message: "Asset discarded" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
