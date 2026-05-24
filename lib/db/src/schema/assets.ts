import { pgTable, text, serial, timestamp, integer, boolean, numeric, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tenantsTable } from "./tenants";
import { departmentsTable } from "./departments";
import { locationsTable } from "./locations";

export const assetsTable = pgTable("assets", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenantsTable.id),
  assetPhoto: text("asset_photo"),
  assetName: text("asset_name").notNull(),
  assetCode: text("asset_code").notNull(),
  qrCode: text("qr_code"),
  assetCategory: text("asset_category").notNull(),
  departmentId: integer("department_id").notNull().references(() => departmentsTable.id),
  currentLocationId: integer("current_location_id").references(() => locationsTable.id),
  assignedToUserId: integer("assigned_to_user_id"),
  assignedToPersonName: text("assigned_to_person_name"),
  quantity: integer("quantity").notNull().default(1),
  isBulkAsset: boolean("is_bulk_asset").notNull().default(false),
  purchaseDate: date("purchase_date"),
  purchaseValue: numeric("purchase_value", { precision: 12, scale: 2 }),
  vendorName: text("vendor_name"),
  invoiceNumber: text("invoice_number"),
  warrantyStartDate: date("warranty_start_date"),
  warrantyEndDate: date("warranty_end_date"),
  amcDetails: text("amc_details"),
  condition: text("condition").notNull().default("Good"),
  status: text("status").notNull().default("In Use"),
  remarks: text("remarks"),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAssetSchema = createInsertSchema(assetsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAsset = z.infer<typeof insertAssetSchema>;
export type Asset = typeof assetsTable.$inferSelect;
