import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tenantsTable } from "./tenants";
import { departmentsTable } from "./departments";
import { locationsTable } from "./locations";

export const inventoryItemsTable = pgTable("inventory_items", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenantsTable.id),
  departmentId: integer("department_id").notNull().references(() => departmentsTable.id),
  itemPhoto: text("item_photo"),
  itemName: text("item_name").notNull(),
  itemCode: text("item_code").notNull(),
  category: text("category").notNull(),
  itemType: text("item_type").notNull().default("Consumable"),
  description: text("description"),
  usedFor: text("used_for"),
  unit: text("unit").notNull().default("Nos"),
  openingStock: integer("opening_stock").notNull().default(0),
  currentStock: integer("current_stock").notNull().default(0),
  minimumStockLevel: integer("minimum_stock_level").notNull().default(0),
  reorderLevel: integer("reorder_level").notNull().default(0),
  locationId: integer("location_id").references(() => locationsTable.id),
  rackNo: text("rack_no"),
  shelfNo: text("shelf_no"),
  status: text("status").notNull().default("Active"),
  remarks: text("remarks"),
  createdBy: integer("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertInventoryItemSchema = createInsertSchema(inventoryItemsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertInventoryItem = z.infer<typeof insertInventoryItemSchema>;
export type InventoryItem = typeof inventoryItemsTable.$inferSelect;
