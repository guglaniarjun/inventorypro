import { db } from "@workspace/db";
import {
  tenantsTable,
  usersTable,
  departmentsTable,
  locationsTable,
  inventoryItemsTable,
  stockTransactionsTable,
  assetsTable,
  assetMovementsTable,
  auditsTable,
  auditItemsTable,
} from "@workspace/db";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

async function main() {
  console.log("Seeding database...");

  // 1. Platform Super Admin (no tenant)
  const existingAdmin = await db.select().from(usersTable).where(eq(usersTable.username, "platformadmin")).limit(1);
  if (existingAdmin.length === 0) {
    await db.insert(usersTable).values({
      tenantId: null,
      username: "platformadmin",
      fullName: "Platform Administrator",
      email: "platform@inventorypro.io",
      passwordHash: bcrypt.hashSync("admin123", 10),
      role: "platform_super_admin",
      status: "active",
    });
    console.log("Created platform admin");
  }

  // 2. Tenant: Springfield Public School
  let tenantId: number;
  const existingTenant = await db.select().from(tenantsTable).where(eq(tenantsTable.code, "SPS001")).limit(1);
  if (existingTenant.length > 0) {
    tenantId = existingTenant[0].id;
    console.log("Tenant already exists");
  } else {
    const [tenant] = await db.insert(tenantsTable).values({
      name: "Springfield Public School",
      code: "SPS001",
      address: "123 Elm Street, Springfield",
      contactPerson: "Principal Henry Brown",
      phone: "+1-555-0100",
      email: "admin@springfieldps.edu",
      subscriptionPlan: "premium",
      status: "active",
    }).returning();
    tenantId = tenant.id;
    console.log("Created tenant:", tenantId);
  }

  // 3. Tenant Admin
  const existingTenantAdmin = await db.select().from(usersTable).where(eq(usersTable.username, "admin")).limit(1);
  if (existingTenantAdmin.length === 0) {
    await db.insert(usersTable).values({
      tenantId,
      username: "admin",
      fullName: "School Administrator",
      email: "admin@springfieldps.edu",
      passwordHash: bcrypt.hashSync("admin123", 10),
      role: "tenant_super_admin",
      status: "active",
    });
    console.log("Created tenant admin");
  }

  // 4. Departments
  const deptData = [
    { departmentCode: "PHYS", departmentName: "Physics Lab", inchargeName: "Dr. Rachel Green", location: "Block A, Lab Wing" },
    { departmentCode: "CHEM", departmentName: "Chemistry Lab", inchargeName: "Dr. Mike Chen", location: "Block A, Lab Wing" },
    { departmentCode: "HSKG", departmentName: "Housekeeping", inchargeName: "Mrs. Sarah James", location: "Admin Block" },
    { departmentCode: "MAINT", departmentName: "Maintenance", inchargeName: "Mr. Tom Wilson", location: "Ground Floor, Utility" },
    { departmentCode: "KITCH", departmentName: "Kitchen & Canteen", inchargeName: "Mrs. Priya Patel", location: "Block B, Ground Floor" },
    { departmentCode: "HOSTEL", departmentName: "Hostel", inchargeName: "Mr. David Kumar", location: "Block C, Hostel Wing" },
    { departmentCode: "SPORTS", departmentName: "Sports", inchargeName: "Coach James Taylor", location: "Sports Complex" },
  ];

  const deptMap: Record<string, number> = {};
  for (const dept of deptData) {
    const existing = await db.select().from(departmentsTable).where(eq(departmentsTable.departmentCode, dept.departmentCode)).limit(1);
    if (existing.length > 0) {
      deptMap[dept.departmentCode] = existing[0].id;
    } else {
      const [d] = await db.insert(departmentsTable).values({ tenantId, ...dept }).returning();
      deptMap[dept.departmentCode] = d.id;
    }
  }
  console.log("Departments ready:", Object.keys(deptMap));

  // 5. Department Users + Auditor
  const userSeeds = [
    { username: "physicslab", fullName: "Rachel Green", email: "physics@springfieldps.edu", role: "department_incharge", deptCode: "PHYS" },
    { username: "chemistrylab", fullName: "Mike Chen", email: "chemistry@springfieldps.edu", role: "department_incharge", deptCode: "CHEM" },
    { username: "housekeeping", fullName: "Sarah James", email: "hk@springfieldps.edu", role: "department_incharge", deptCode: "HSKG" },
    { username: "maintenance", fullName: "Tom Wilson", email: "maint@springfieldps.edu", role: "department_incharge", deptCode: "MAINT" },
    { username: "kitchen", fullName: "Priya Patel", email: "kitchen@springfieldps.edu", role: "department_incharge", deptCode: "KITCH" },
    { username: "hostel", fullName: "David Kumar", email: "hostel@springfieldps.edu", role: "department_incharge", deptCode: "HOSTEL" },
    { username: "sports", fullName: "James Taylor", email: "sports@springfieldps.edu", role: "department_incharge", deptCode: "SPORTS" },
    { username: "auditor", fullName: "Audit Officer", email: "audit@springfieldps.edu", role: "auditor", deptCode: null },
  ];

  const userMap: Record<string, number> = {};
  for (const u of userSeeds) {
    const existing = await db.select().from(usersTable).where(eq(usersTable.username, u.username)).limit(1);
    if (existing.length > 0) {
      userMap[u.username] = existing[0].id;
    } else {
      const [created] = await db.insert(usersTable).values({
        tenantId,
        username: u.username,
        fullName: u.fullName,
        email: u.email,
        passwordHash: bcrypt.hashSync("admin123", 10),
        role: u.role,
        departmentId: u.deptCode ? deptMap[u.deptCode] : null,
        status: "active",
      }).returning();
      userMap[u.username] = created.id;
    }
  }
  console.log("Users ready");

  // Get admin user id for transactions
  const [adminUser] = await db.select().from(usersTable).where(eq(usersTable.username, "admin")).limit(1);
  const adminId = adminUser?.id ?? 1;

  // 6. Locations
  const locSeeds = [
    { campusName: "Main Campus", buildingName: "Block A", floorName: "Ground Floor", roomName: "Store Room 1", rackNo: "R01", shelfNo: "S01" },
    { campusName: "Main Campus", buildingName: "Block A", floorName: "First Floor", roomName: "Physics Lab Store", rackNo: "R01" },
    { campusName: "Main Campus", buildingName: "Block A", floorName: "First Floor", roomName: "Chemistry Lab Store", rackNo: "R02" },
    { campusName: "Main Campus", buildingName: "Block B", floorName: "Ground Floor", roomName: "Kitchen Store", rackNo: "K01" },
    { campusName: "Main Campus", buildingName: "Block C", floorName: "Ground Floor", roomName: "Hostel Store" },
    { campusName: "Sports Complex", buildingName: "Equipment Room", roomName: "Sports Store" },
    { campusName: "Main Campus", buildingName: "Admin Block", floorName: "Ground Floor", roomName: "Main Store", rackNo: "R01", shelfNo: "S01", binNo: "B01" },
  ];

  const locIds: number[] = [];
  for (const loc of locSeeds) {
    const existing = await db.select().from(locationsTable).where(eq(locationsTable.campusName, loc.campusName)).limit(1);
    if (existing.length > 0) {
      locIds.push(existing[0].id);
    } else {
      const [l] = await db.insert(locationsTable).values({ tenantId, ...loc }).returning();
      locIds.push(l.id);
    }
  }
  console.log("Locations ready");

  // 7. Inventory Items
  const inventorySeeds = [
    // Chemistry Lab
    { deptCode: "CHEM", itemName: "Hydrochloric Acid (500ml)", itemCode: "CHEM-001", category: "Chemicals", itemType: "Consumable", unit: "Bottle", openingStock: 50, currentStock: 32, minimumStockLevel: 10, reorderLevel: 15, locationId: locIds[2] },
    { deptCode: "CHEM", itemName: "Sodium Hydroxide (250g)", itemCode: "CHEM-002", category: "Chemicals", itemType: "Consumable", unit: "Pack", openingStock: 30, currentStock: 8, minimumStockLevel: 10, reorderLevel: 12, locationId: locIds[2], status: "Low Stock" },
    { deptCode: "CHEM", itemName: "Test Tubes (Pack of 50)", itemCode: "CHEM-003", category: "Glassware", itemType: "Non-Consumable", unit: "Pack", openingStock: 20, currentStock: 15, minimumStockLevel: 5, reorderLevel: 8, locationId: locIds[2] },
    { deptCode: "CHEM", itemName: "Bunsen Burner", itemCode: "CHEM-004", category: "Equipment", itemType: "Non-Consumable", unit: "Nos", openingStock: 12, currentStock: 10, minimumStockLevel: 5, reorderLevel: 6, locationId: locIds[2] },
    { deptCode: "CHEM", itemName: "Filter Paper (100 sheets)", itemCode: "CHEM-005", category: "Consumables", itemType: "Consumable", unit: "Pack", openingStock: 40, currentStock: 22, minimumStockLevel: 5, reorderLevel: 10, locationId: locIds[2] },

    // Physics Lab
    { deptCode: "PHYS", itemName: "Vernier Caliper", itemCode: "PHYS-001", category: "Instruments", itemType: "Non-Consumable", unit: "Nos", openingStock: 20, currentStock: 18, minimumStockLevel: 5, reorderLevel: 8, locationId: locIds[1] },
    { deptCode: "PHYS", itemName: "Digital Multimeter", itemCode: "PHYS-002", category: "Instruments", itemType: "Non-Consumable", unit: "Nos", openingStock: 15, currentStock: 13, minimumStockLevel: 5, reorderLevel: 6, locationId: locIds[1] },
    { deptCode: "PHYS", itemName: "Copper Wire (100m roll)", itemCode: "PHYS-003", category: "Materials", itemType: "Consumable", unit: "Roll", openingStock: 25, currentStock: 3, minimumStockLevel: 5, reorderLevel: 8, locationId: locIds[1], status: "Low Stock" },
    { deptCode: "PHYS", itemName: "Resistor Set", itemCode: "PHYS-004", category: "Components", itemType: "Consumable", unit: "Set", openingStock: 50, currentStock: 35, minimumStockLevel: 10, reorderLevel: 15, locationId: locIds[1] },

    // Kitchen
    { deptCode: "KITCH", itemName: "Rice (50kg bag)", itemCode: "KITCH-001", category: "Food Grains", itemType: "Consumable", unit: "Bag", openingStock: 100, currentStock: 45, minimumStockLevel: 20, reorderLevel: 30, locationId: locIds[3] },
    { deptCode: "KITCH", itemName: "Cooking Oil (5L can)", itemCode: "KITCH-002", category: "Oils & Fats", itemType: "Consumable", unit: "Can", openingStock: 60, currentStock: 12, minimumStockLevel: 15, reorderLevel: 20, locationId: locIds[3], status: "Low Stock" },
    { deptCode: "KITCH", itemName: "LPG Gas Cylinder", itemCode: "KITCH-003", category: "Fuel", itemType: "Consumable", unit: "Cylinder", openingStock: 10, currentStock: 4, minimumStockLevel: 3, reorderLevel: 5, locationId: locIds[3] },
    { deptCode: "KITCH", itemName: "Wheat Flour (25kg)", itemCode: "KITCH-004", category: "Food Grains", itemType: "Consumable", unit: "Bag", openingStock: 80, currentStock: 28, minimumStockLevel: 15, reorderLevel: 25, locationId: locIds[3] },

    // Housekeeping
    { deptCode: "HSKG", itemName: "Phenyl Floor Cleaner (5L)", itemCode: "HSKG-001", category: "Cleaning Agents", itemType: "Consumable", unit: "Bottle", openingStock: 30, currentStock: 18, minimumStockLevel: 5, reorderLevel: 10, locationId: locIds[0] },
    { deptCode: "HSKG", itemName: "Toilet Paper Rolls (Pack 12)", itemCode: "HSKG-002", category: "Sanitary", itemType: "Consumable", unit: "Pack", openingStock: 100, currentStock: 42, minimumStockLevel: 20, reorderLevel: 30, locationId: locIds[0] },
    { deptCode: "HSKG", itemName: "Mop with Bucket", itemCode: "HSKG-003", category: "Equipment", itemType: "Non-Consumable", unit: "Set", openingStock: 15, currentStock: 11, minimumStockLevel: 3, reorderLevel: 5, locationId: locIds[0] },
    { deptCode: "HSKG", itemName: "Broom (Soft)", itemCode: "HSKG-004", category: "Equipment", itemType: "Non-Consumable", unit: "Nos", openingStock: 25, currentStock: 20, minimumStockLevel: 5, reorderLevel: 8, locationId: locIds[0] },

    // Maintenance
    { deptCode: "MAINT", itemName: "Electrical Tape (Black)", itemCode: "MAINT-001", category: "Electrical", itemType: "Consumable", unit: "Roll", openingStock: 50, currentStock: 28, minimumStockLevel: 10, reorderLevel: 15, locationId: locIds[0] },
    { deptCode: "MAINT", itemName: "PVC Conduit (3m)", itemCode: "MAINT-002", category: "Electrical", itemType: "Non-Consumable", unit: "Length", openingStock: 40, currentStock: 22, minimumStockLevel: 10, reorderLevel: 15, locationId: locIds[0] },
    { deptCode: "MAINT", itemName: "Paint (White, 20L)", itemCode: "MAINT-003", category: "Paints", itemType: "Consumable", unit: "Can", openingStock: 20, currentStock: 7, minimumStockLevel: 5, reorderLevel: 8, locationId: locIds[0] },
    { deptCode: "MAINT", itemName: "Cement (50kg bag)", itemCode: "MAINT-004", category: "Civil", itemType: "Consumable", unit: "Bag", openingStock: 30, currentStock: 12, minimumStockLevel: 5, reorderLevel: 10, locationId: locIds[0] },

    // Sports
    { deptCode: "SPORTS", itemName: "Football", itemCode: "SPORTS-001", category: "Balls", itemType: "Non-Consumable", unit: "Nos", openingStock: 15, currentStock: 12, minimumStockLevel: 5, reorderLevel: 8, locationId: locIds[5] },
    { deptCode: "SPORTS", itemName: "Cricket Bat", itemCode: "SPORTS-002", category: "Cricket", itemType: "Non-Consumable", unit: "Nos", openingStock: 20, currentStock: 16, minimumStockLevel: 5, reorderLevel: 8, locationId: locIds[5] },
    { deptCode: "SPORTS", itemName: "Badminton Shuttle (Tube)", itemCode: "SPORTS-003", category: "Badminton", itemType: "Consumable", unit: "Tube", openingStock: 50, currentStock: 22, minimumStockLevel: 10, reorderLevel: 15, locationId: locIds[5] },
    { deptCode: "SPORTS", itemName: "First Aid Kit", itemCode: "SPORTS-004", category: "Medical", itemType: "Non-Consumable", unit: "Kit", openingStock: 5, currentStock: 4, minimumStockLevel: 2, reorderLevel: 3, locationId: locIds[5] },

    // Hostel
    { deptCode: "HOSTEL", itemName: "Bed Sheet (Single)", itemCode: "HOSTEL-001", category: "Linen", itemType: "Non-Consumable", unit: "Nos", openingStock: 200, currentStock: 185, minimumStockLevel: 50, reorderLevel: 80, locationId: locIds[4] },
    { deptCode: "HOSTEL", itemName: "Pillow", itemCode: "HOSTEL-002", category: "Bedding", itemType: "Non-Consumable", unit: "Nos", openingStock: 150, currentStock: 138, minimumStockLevel: 30, reorderLevel: 50, locationId: locIds[4] },
    { deptCode: "HOSTEL", itemName: "Bath Soap (Pack 6)", itemCode: "HOSTEL-003", category: "Toiletries", itemType: "Consumable", unit: "Pack", openingStock: 80, currentStock: 35, minimumStockLevel: 15, reorderLevel: 25, locationId: locIds[4] },
  ];

  const itemMap: Record<string, number> = {};
  for (const seed of inventorySeeds) {
    const existing = await db.select().from(inventoryItemsTable).where(eq(inventoryItemsTable.itemCode, seed.itemCode)).limit(1);
    if (existing.length > 0) {
      itemMap[seed.itemCode] = existing[0].id;
    } else {
      const { deptCode, ...rest } = seed;
      const [item] = await db.insert(inventoryItemsTable).values({
        tenantId,
        departmentId: deptMap[deptCode]!,
        createdBy: adminId,
        status: (rest as any).status ?? "Active",
        ...rest,
      }).returning();
      itemMap[seed.itemCode] = item.id;
    }
  }
  console.log("Inventory items ready:", Object.keys(itemMap).length);

  // 8. Stock Transactions (recent activity)
  const txCount = await db.select().from(stockTransactionsTable).limit(1);
  if (txCount.length === 0) {
    const txSeeds = [
      { itemCode: "CHEM-001", type: "Purchase/Stock In", qty: 20, dept: "CHEM", date: "2026-05-20" },
      { itemCode: "CHEM-002", type: "Usage/Stock Out", qty: 5, dept: "CHEM", date: "2026-05-21" },
      { itemCode: "KITCH-001", type: "Usage/Stock Out", qty: 15, dept: "KITCH", date: "2026-05-22" },
      { itemCode: "KITCH-002", type: "Purchase/Stock In", qty: 10, dept: "KITCH", date: "2026-05-20" },
      { itemCode: "PHYS-003", type: "Usage/Stock Out", qty: 8, dept: "PHYS", date: "2026-05-23" },
      { itemCode: "HSKG-001", type: "Purchase/Stock In", qty: 12, dept: "HSKG", date: "2026-05-19" },
      { itemCode: "MAINT-003", type: "Usage/Stock Out", qty: 3, dept: "MAINT", date: "2026-05-21" },
      { itemCode: "SPORTS-001", type: "Issue to Staff", qty: 2, dept: "SPORTS", date: "2026-05-22" },
      { itemCode: "HOSTEL-003", type: "Usage/Stock Out", qty: 10, dept: "HOSTEL", date: "2026-05-23" },
      { itemCode: "CHEM-003", type: "Damage", qty: 1, dept: "CHEM", date: "2026-05-18" },
    ];

    for (const tx of txSeeds) {
      const itemId = itemMap[tx.itemCode];
      if (!itemId) continue;
      const [item] = await db.select().from(inventoryItemsTable).where(eq(inventoryItemsTable.id, itemId)).limit(1);
      if (!item) continue;
      const before = item.currentStock;
      const isIn = ["Purchase/Stock In", "Return", "Opening Stock"].includes(tx.type);
      const after = isIn ? before + tx.qty : Math.max(0, before - tx.qty);
      await db.insert(stockTransactionsTable).values({
        tenantId, itemId, departmentId: deptMap[tx.dept]!,
        transactionType: tx.type, quantity: tx.qty, beforeStock: before, afterStock: after,
        transactionDate: tx.date, enteredBy: adminId, approvalStatus: "Not Required",
      });
    }
    console.log("Transactions seeded");
  }

  // 9. Assets
  const assetSeeds = [
    { deptCode: "PHYS", assetName: "Digital Oscilloscope", assetCode: "PHY-AST-001", assetCategory: "Instruments", quantity: 2, isBulkAsset: false, purchaseValue: "45000", condition: "Good", status: "In Use", vendorName: "TechEquip India", purchaseDate: "2023-04-10", warrantyEndDate: "2026-04-09", locationId: locIds[1] },
    { deptCode: "PHYS", assetName: "Optical Bench Set", assetCode: "PHY-AST-002", assetCategory: "Instruments", quantity: 3, isBulkAsset: false, purchaseValue: "12000", condition: "Good", status: "In Use", vendorName: "ScienceLab Co", purchaseDate: "2022-06-15", locationId: locIds[1] },
    { deptCode: "CHEM", assetName: "Analytical Balance", assetCode: "CHEM-AST-001", assetCategory: "Equipment", quantity: 1, isBulkAsset: false, purchaseValue: "85000", condition: "Excellent", status: "In Use", vendorName: "Shimadzu India", purchaseDate: "2024-01-05", warrantyEndDate: "2027-01-04", locationId: locIds[2] },
    { deptCode: "CHEM", assetName: "Fume Hood", assetCode: "CHEM-AST-002", assetCategory: "Safety Equipment", quantity: 1, isBulkAsset: false, purchaseValue: "120000", condition: "Good", status: "In Use", vendorName: "LabSafe Solutions", purchaseDate: "2021-08-20", locationId: locIds[2] },
    { deptCode: "KITCH", assetName: "Commercial Gas Stove (4 Burner)", assetCode: "KITCH-AST-001", assetCategory: "Kitchen Equipment", quantity: 4, isBulkAsset: true, purchaseValue: "18000", condition: "Good", status: "In Use", vendorName: "Prestige Commercial", purchaseDate: "2022-03-12", locationId: locIds[3] },
    { deptCode: "KITCH", assetName: "Industrial Mixer", assetCode: "KITCH-AST-002", assetCategory: "Kitchen Equipment", quantity: 1, isBulkAsset: false, purchaseValue: "35000", condition: "Repair Needed", status: "Under Repair", vendorName: "Hobart India", purchaseDate: "2020-11-28", locationId: locIds[3] },
    { deptCode: "MAINT", assetName: "Electric Drill", assetCode: "MAINT-AST-001", assetCategory: "Power Tools", quantity: 3, isBulkAsset: true, purchaseValue: "4500", condition: "Good", status: "In Use", vendorName: "Bosch India", purchaseDate: "2023-07-14", locationId: locIds[0] },
    { deptCode: "MAINT", assetName: "Angle Grinder", assetCode: "MAINT-AST-002", assetCategory: "Power Tools", quantity: 2, isBulkAsset: true, purchaseValue: "3800", condition: "Average", status: "In Store", vendorName: "DeWalt India", purchaseDate: "2022-09-05", locationId: locIds[0] },
    { deptCode: "SPORTS", assetName: "Treadmill", assetCode: "SPORTS-AST-001", assetCategory: "Fitness Equipment", quantity: 2, isBulkAsset: false, purchaseValue: "65000", condition: "Good", status: "In Use", vendorName: "Afton Fitness", purchaseDate: "2023-01-18", warrantyEndDate: "2026-01-17", locationId: locIds[5] },
    { deptCode: "SPORTS", assetName: "Badminton Net (Competition)", assetCode: "SPORTS-AST-002", assetCategory: "Sports Equipment", quantity: 4, isBulkAsset: true, purchaseValue: "2800", condition: "Good", status: "In Use", vendorName: "Yonex India", purchaseDate: "2024-02-10", locationId: locIds[5] },
    { deptCode: "HOSTEL", assetName: "Bunk Bed (Steel)", assetCode: "HOSTEL-AST-001", assetCategory: "Furniture", quantity: 50, isBulkAsset: true, purchaseValue: "8500", condition: "Good", status: "In Use", vendorName: "Steel Craft", purchaseDate: "2021-06-01", locationId: locIds[4] },
    { deptCode: "HOSTEL", assetName: "Water Purifier (RO+UV)", assetCode: "HOSTEL-AST-002", assetCategory: "Appliances", quantity: 3, isBulkAsset: true, purchaseValue: "22000", condition: "Good", status: "In Use", vendorName: "Kent RO", purchaseDate: "2023-08-15", warrantyEndDate: "2026-08-14", locationId: locIds[4] },
    { deptCode: "HSKG", assetName: "Vacuum Cleaner (Industrial)", assetCode: "HSKG-AST-001", assetCategory: "Cleaning Equipment", quantity: 2, isBulkAsset: false, purchaseValue: "28000", condition: "Good", status: "In Use", vendorName: "Karcher India", purchaseDate: "2023-05-22", warrantyEndDate: "2025-05-21", locationId: locIds[0] },
    { deptCode: "HSKG", assetName: "Floor Scrubber Machine", assetCode: "HSKG-AST-002", assetCategory: "Cleaning Equipment", quantity: 1, isBulkAsset: false, purchaseValue: "95000", condition: "Excellent", status: "In Use", vendorName: "Tennant India", purchaseDate: "2024-03-10", warrantyEndDate: "2027-03-09", locationId: locIds[0] },
  ];

  for (const seed of assetSeeds) {
    const existing = await db.select().from(assetsTable).where(eq(assetsTable.assetCode, seed.assetCode)).limit(1);
    if (existing.length === 0) {
      const { deptCode, locationId, ...rest } = seed;
      await db.insert(assetsTable).values({
        tenantId,
        departmentId: deptMap[deptCode]!,
        currentLocationId: locationId,
        createdBy: adminId,
        ...rest,
      });
    }
  }
  console.log("Assets seeded");

  // 10. Audits
  const auditCount = await db.select().from(auditsTable).limit(1);
  if (auditCount.length === 0) {
    const auditorId = userMap["auditor"] ?? adminId;
    const [audit1] = await db.insert(auditsTable).values({
      tenantId, auditType: "inventory",
      departmentId: deptMap["CHEM"]!,
      auditTitle: "Chemistry Lab Q1 Audit 2026",
      auditDate: "2026-04-15",
      auditorId,
      status: "Completed",
      totalItems: 5, shortageCount: 1, excessCount: 0, missingCount: 0, damagedCount: 1,
      completedAt: new Date("2026-04-15"),
    }).returning();

    await db.insert(auditItemsTable).values([
      { auditId: audit1.id, referenceId: itemMap["CHEM-001"]!, referenceName: "Hydrochloric Acid (500ml)", referenceCode: "CHEM-001", expectedQuantity: 35, physicalQuantity: 32, difference: -3, conditionFound: "Good", remarks: "3 bottles unaccounted" },
      { auditId: audit1.id, referenceId: itemMap["CHEM-002"]!, referenceName: "Sodium Hydroxide (250g)", referenceCode: "CHEM-002", expectedQuantity: 10, physicalQuantity: 8, difference: -2, conditionFound: "Good", damageStatus: "None" },
      { auditId: audit1.id, referenceId: itemMap["CHEM-003"]!, referenceName: "Test Tubes (Pack of 50)", referenceCode: "CHEM-003", expectedQuantity: 15, physicalQuantity: 15, difference: 0, conditionFound: "Damaged", damageStatus: "1 pack broken" },
    ]);

    const [audit2] = await db.insert(auditsTable).values({
      tenantId, auditType: "asset",
      departmentId: deptMap["PHYS"]!,
      auditTitle: "Physics Lab Asset Verification May 2026",
      auditDate: "2026-05-10",
      auditorId,
      status: "In Progress",
      totalItems: 2, shortageCount: 0, excessCount: 0, missingCount: 0, damagedCount: 0,
    }).returning();
    console.log("Audits seeded");
  }

  console.log("\nSeed complete!");
  console.log("Login credentials:");
  console.log("  Platform Admin:  platformadmin / admin123");
  console.log("  Tenant Admin:    admin / admin123");
  console.log("  Physics Lab:     physicslab / admin123");
  console.log("  Chemistry Lab:   chemistrylab / admin123");
  console.log("  Kitchen:         kitchen / admin123");
  console.log("  Auditor:         auditor / admin123");

  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
