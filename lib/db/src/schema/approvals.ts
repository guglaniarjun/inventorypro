import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tenantsTable } from "./tenants";

export const approvalsTable = pgTable("approvals", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenantsTable.id),
  module: text("module").notNull(),
  recordId: integer("record_id").notNull(),
  description: text("description").notNull(),
  requestedBy: integer("requested_by").notNull(),
  status: text("status").notNull().default("Pending"),
  processedBy: integer("processed_by"),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  remarks: text("remarks"),
  requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertApprovalSchema = createInsertSchema(approvalsTable).omit({ id: true, createdAt: true });
export type InsertApproval = z.infer<typeof insertApprovalSchema>;
export type Approval = typeof approvalsTable.$inferSelect;
