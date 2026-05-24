import { pgTable, text, serial, timestamp, integer, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tenantsTable } from "./tenants";
import { inventoryItemsTable } from "./inventory";
import { departmentsTable } from "./departments";

export const stockTransactionsTable = pgTable("stock_transactions", {
  id: serial("id").primaryKey(),
  tenantId: integer("tenant_id").notNull().references(() => tenantsTable.id),
  itemId: integer("item_id").notNull().references(() => inventoryItemsTable.id),
  departmentId: integer("department_id").notNull().references(() => departmentsTable.id),
  transactionType: text("transaction_type").notNull(),
  quantity: integer("quantity").notNull(),
  beforeStock: integer("before_stock").notNull(),
  afterStock: integer("after_stock").notNull(),
  fromDepartmentId: integer("from_department_id"),
  toDepartmentId: integer("to_department_id"),
  fromLocationId: integer("from_location_id"),
  toLocationId: integer("to_location_id"),
  transactionDate: date("transaction_date").notNull(),
  remarks: text("remarks"),
  photoProof: text("photo_proof"),
  enteredBy: integer("entered_by").notNull(),
  approvedBy: integer("approved_by"),
  approvalStatus: text("approval_status").notNull().default("Not Required"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStockTransactionSchema = createInsertSchema(stockTransactionsTable).omit({ id: true, createdAt: true });
export type InsertStockTransaction = z.infer<typeof insertStockTransactionSchema>;
export type StockTransaction = typeof stockTransactionsTable.$inferSelect;
