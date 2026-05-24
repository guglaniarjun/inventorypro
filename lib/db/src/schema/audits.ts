import { pgTable, text, serial, timestamp, integer, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tenantsTable } from "./tenants";
import { departmentsTable } from "./departments";

export const auditsTable = pgTable("audits", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenantsTable.id),
  auditType: text("audit_type").notNull().default("inventory"),
  departmentId: integer("department_id").notNull().references(() => departmentsTable.id),
  auditTitle: text("audit_title").notNull(),
  auditDate: date("audit_date").notNull(),
  auditorId: integer("auditor_id").notNull(),
  status: text("status").notNull().default("Draft"),
  totalItems: integer("total_items").notNull().default(0),
  shortageCount: integer("shortage_count").notNull().default(0),
  excessCount: integer("excess_count").notNull().default(0),
  missingCount: integer("missing_count").notNull().default(0),
  damagedCount: integer("damaged_count").notNull().default(0),
  remarks: text("remarks"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const auditItemsTable = pgTable("audit_items", {
  id: serial("id").primaryKey(),
  auditId: integer("audit_id").notNull().references(() => auditsTable.id),
  referenceId: integer("reference_id").notNull(),
  referenceName: text("reference_name").notNull(),
  referenceCode: text("reference_code").notNull(),
  expectedQuantity: integer("expected_quantity").notNull(),
  physicalQuantity: integer("physical_quantity").notNull(),
  difference: integer("difference").notNull().default(0),
  expectedLocation: text("expected_location"),
  actualLocation: text("actual_location"),
  conditionFound: text("condition_found"),
  damageStatus: text("damage_status"),
  photoProof: text("photo_proof"),
  remarks: text("remarks"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAuditSchema = createInsertSchema(auditsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAuditItemSchema = createInsertSchema(auditItemsTable).omit({ id: true, createdAt: true });
export type InsertAudit = z.infer<typeof insertAuditSchema>;
export type InsertAuditItem = z.infer<typeof insertAuditItemSchema>;
export type Audit = typeof auditsTable.$inferSelect;
export type AuditItem = typeof auditItemsTable.$inferSelect;
