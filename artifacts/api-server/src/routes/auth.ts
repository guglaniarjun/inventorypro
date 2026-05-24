import { Router } from "express";
import { db, usersTable, tenantsTable, departmentsTable, activityLogsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { requireAuth } from "../middlewares/auth";
import type { SessionUser } from "../middlewares/auth";

const router = Router();

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: "Username and password required" });
      return;
    }

    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.username, username))
      .limit(1);

    if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
      res.status(401).json({ error: "Invalid username or password" });
      return;
    }

    if (user.status !== "active") {
      res.status(401).json({ error: "Account is inactive" });
      return;
    }

    let tenantName: string | null = null;
    let departmentName: string | null = null;

    if (user.tenantId) {
      const [tenant] = await db.select({ name: tenantsTable.name }).from(tenantsTable).where(eq(tenantsTable.id, user.tenantId)).limit(1);
      tenantName = tenant?.name ?? null;
    }

    if (user.departmentId) {
      const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, user.departmentId)).limit(1);
      departmentName = dept?.departmentName ?? null;
    }

    const sessionUser: SessionUser = {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId ?? null,
      departmentId: user.departmentId ?? null,
    };

    req.session.user = sessionUser;

    await db.update(usersTable).set({ lastLoginAt: new Date() }).where(eq(usersTable.id, user.id));

    await db.insert(activityLogsTable).values({
      tenantId: user.tenantId ?? null,
      userId: user.id,
      userName: user.fullName,
      actionType: "login",
      module: "auth",
      description: `${user.fullName} logged in`,
      ipAddress: req.ip ?? null,
      timestamp: new Date(),
    });

    res.json({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId ?? null,
      tenantName,
      departmentId: user.departmentId ?? null,
      departmentName,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/logout", requireAuth, async (req, res) => {
  const user = req.session.user!;
  await db.insert(activityLogsTable).values({
    tenantId: user.tenantId ?? null,
    userId: user.id,
    userName: user.fullName,
    actionType: "logout",
    module: "auth",
    description: `${user.fullName} logged out`,
    ipAddress: req.ip ?? null,
    timestamp: new Date(),
  }).catch(() => {});

  req.session.destroy(() => {});
  res.json({ message: "Logged out" });
});

router.get("/me", requireAuth, async (req, res) => {
  const user = req.session.user!;
  let tenantName: string | null = null;
  let departmentName: string | null = null;

  if (user.tenantId) {
    const [tenant] = await db.select({ name: tenantsTable.name }).from(tenantsTable).where(eq(tenantsTable.id, user.tenantId)).limit(1);
    tenantName = tenant?.name ?? null;
  }

  if (user.departmentId) {
    const [dept] = await db.select({ departmentName: departmentsTable.departmentName }).from(departmentsTable).where(eq(departmentsTable.id, user.departmentId)).limit(1);
    departmentName = dept?.departmentName ?? null;
  }

  res.json({
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
    tenantName,
    departmentId: user.departmentId,
    departmentName,
  });
});

export default router;
