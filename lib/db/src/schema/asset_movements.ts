import { pgTable, text, serial, timestamp, integer, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tenantsTable } from "./tenants";
import { assetsTable } from "./assets";

export const assetMovementsTable = pgTable("asset_movements", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenantsTable.id),
  assetId: integer("asset_id").notNull().references(() => assetsTable.id),
  movementType: text("movement_type").notNull(),
  quantity: integer("quantity").notNull().default(1),
  fromDepartmentId: integer("from_department_id"),
  toDepartmentId: integer("to_department_id"),
  fromLocationId: integer("from_location_id"),
  toLocationId: integer("to_location_id"),
  fromPerson: text("from_person"),
  toPerson: text("to_person"),
  movementDate: date("movement_date").notNull(),
  movedBy: integer("moved_by").notNull(),
  approvedBy: integer("approved_by"),
  approvalStatus: text("approval_status").notNull().default("Not Required"),
  remarks: text("remarks"),
  photoProof: text("photo_proof"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAssetMovementSchema = createInsertSchema(assetMovementsTable).omit({ id: true, createdAt: true });
export type InsertAssetMovement = z.infer<typeof insertAssetMovementSchema>;
export type AssetMovement = typeof assetMovementsTable.$inferSelect;
