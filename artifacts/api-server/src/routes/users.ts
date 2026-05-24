import { Router } from "express";
import { db, usersTable, departmentsTable } from "@workspace/db";
import { eq, and, count, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function tenantFilter(req: any) {
  const user = req.session.user!;
  if (user.role === "platform_super_admin") return undefined;
  return eq(usersTable.tenantId, user.tenantId!);
}

router.get("/", requireAuth, async (req, res) => {
  try {
    const page = parseInt(String(req.query.page ?? "1"));
    const limit = parseInt(String(req.query.limit ?? "20"));
    const offset = (page - 1) * limit;
    const filter = tenantFilter(req);

    const conditions = filter ? [filter] : [];
    if (req.query.role) conditions.push(eq(usersTable.role, String(req.query.role)));
    if (req.query.status) conditions.push(eq(usersTable.status, String(req.query.status)));
    if (req.query.departmentId) conditions.push(eq(usersTable.departmentId, parseInt(String(req.query.departmentId))));

    const whereClause = conditions.length > 0 ? and(...conditions as any) : undefined;

    const [{ total }] = await db.select({ total: count() }).from(usersTable).where(whereClause);
    const users = await db.select().from(usersTable).where(whereClause).limit(limit).offset(offset).orderBy(usersTable.createdAt);

    const withDept = await Promise.all(users.map(async (u) => {
      let departmentName: string | null = null;
      if (u.departmentId) {
        const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, u.departmentId)).limit(1);
        departmentName = dept?.departmentName ?? null;
      }
      const { passwordHash, ...safe } = u;
      return { ...safe, departmentName };
    }));

    res.json({ data: withDept, meta: { total: Number(total), page, limit, totalPages: Math.ceil(Number(total) / limit) } });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const user = req.session.user!;
    const { username, fullName, email, password, role, departmentId, phone } = req.body;
    const passwordHash = bcrypt.hashSync(password, 10);
    const tenantId = user.role === "platform_super_admin" ? (req.body.tenantId ?? null) : user.tenantId;
    const [newUser] = await db.insert(usersTable).values({ username, fullName, email, passwordHash, role, tenantId, departmentId: departmentId ?? null, phone: phone ?? null }).returning();
    const { passwordHash: _ph, ...safe } = newUser;
    res.status(201).json({ ...safe, departmentName: null });
  } catch (err: any) {
    if (err?.code === "23505") { res.status(400).json({ error: "Username already exists" }); return; }
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
    if (!u) { res.status(404).json({ error: "Not found" }); return; }
    let departmentName: string | null = null;
    if (u.departmentId) {
      const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, u.departmentId)).limit(1);
      departmentName = dept?.departmentName ?? null;
    }
    const { passwordHash, ...safe } = u;
    res.json({ ...safe, departmentName });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { fullName, email, role, departmentId, phone, status } = req.body;
    const [u] = await db.update(usersTable).set({ fullName, email, role, departmentId: departmentId ?? null, phone, status }).where(eq(usersTable.id, id)).returning();
    if (!u) { res.status(404).json({ error: "Not found" }); return; }
    const { passwordHash, ...safe } = u;
    res.json({ ...safe, departmentName: null });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    await db.update(usersTable).set({ status: "inactive" }).where(eq(usersTable.id, id));
    res.json({ message: "User deactivated" });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
