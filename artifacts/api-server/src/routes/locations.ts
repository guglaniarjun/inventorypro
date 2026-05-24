import { Router } from "express";
import { db, locationsTable } from "@workspace/db";
import { eq, and, count, ilike } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function buildFullPath(loc: { campusName: string; buildingName?: string | null; floorName?: string | null; roomName?: string | null; rackNo?: string | null; shelfNo?: string | null; binNo?: string | null }): string {
  const parts = [loc.campusName, loc.buildingName, loc.floorName, loc.roomName, loc.rackNo, loc.shelfNo, loc.binNo].filter(Boolean);
  return parts.join(" > ");
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const page = parseInt(String(req.query.page ?? "1"));
    const limit = parseInt(String(req.query.limit ?? "50"));
    const offset = (page - 1) * limit;

    const conditions = [];
    if (user.tenantId) conditions.push(eq(locationsTable.tenantId, user.tenantId));
    if (req.query.campusName) conditions.push(ilike(locationsTable.campusName, `%${req.query.campusName}%`));
    if (req.query.buildingName) conditions.push(ilike(locationsTable.buildingName!, `%${req.query.buildingName}%`));

    const whereClause = conditions.length > 0 ? and(...conditions as any) : undefined;
    const [{ total }] = await db.select({ total: count() }).from(locationsTable).where(whereClause);
    const locs = await db.select().from(locationsTable).where(whereClause).limit(limit).offset(offset).orderBy(locationsTable.campusName);
    const data = locs.map(l => ({ ...l, fullPath: buildFullPath(l) }));
    res.json({ data, meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) } });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const { campusName, buildingName, floorName, roomName, rackNo, shelfNo, binNo, description } = req.body;
    const [loc] = await db.insert(locationsTable).values({ tenantId: user.tenantId!, campusName, buildingName, floorName, roomName, rackNo, shelfNo, binNo, description }).returning();
    res.status(201).json({ ...loc, fullPath: buildFullPath(loc) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const [loc] = await db.select().from(locationsTable).where(eq(locationsTable.id, parseInt(req.params.id))).limit(1);
    if (!loc) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ ...loc, fullPath: buildFullPath(loc) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", requireAuth, async (req, res) => {
  try {
    const { campusName, buildingName, floorName, roomName, rackNo, shelfNo, binNo, description, status } = req.body;
    const [loc] = await db.update(locationsTable).set({ campusName, buildingName, floorName, roomName, rackNo, shelfNo, binNo, description, status }).where(eq(locationsTable.id, parseInt(req.params.id))).returning();
    if (!loc) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ ...loc, fullPath: buildFullPath(loc) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    await db.update(locationsTable).set({ status: "inactive" }).where(eq(locationsTable.id, parseInt(req.params.id)));
    res.json({ message: "Location deactivated" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
