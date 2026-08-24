import { masterSequelize } from "../src/config/mysql.js";
import { createInvoiceModel } from "../src/model/mysql/tenant/Invoice.js";
import { createInvoiceItemModel } from "../src/model/mysql/tenant/InvoiceItem.js";
import { createInvoiceActionLogModel } from "../src/model/mysql/tenant/InvoiceActionLog.js";
import { createInvoiceActionItemModel } from "../src/model/mysql/tenant/InvoiceActionItem.js";
import { Op } from "sequelize";

async function runActionLogsTests() {
  console.log("🧪 Starting Invoice Action Logs (Edit & Delete Logs) Tests...\n");

  const Invoice = createInvoiceModel(masterSequelize);
  const InvoiceItem = createInvoiceItemModel(masterSequelize);
  const InvoiceActionLog = createInvoiceActionLogModel(masterSequelize);
  const InvoiceActionItem = createInvoiceActionItemModel(masterSequelize);

  // Set up associations for masterSequelize testing
  InvoiceActionLog.hasMany(InvoiceActionItem, { foreignKey: "action_log_id" });
  InvoiceActionItem.belongsTo(InvoiceActionLog, { foreignKey: "action_log_id" });

  try {
    await masterSequelize.sync();

    // 1. Create a dummy posted invoice & items
    const testId = Date.now();
    const inv = await Invoice.create({
      invoice_number: `LOG_TEST_INV_${testId}`,
      fbr_invoice_number: `FBR_LOG_TEST_${testId}`,
      system_invoice_id: `SYS_${testId}`,
      status: "posted",
      submittedDate: new Date(),
      isLocked: false,
      buyerBusinessName: "Action Logs Buyer Ltd",
      buyerNTNCNIC: "123456789",
    });

    const item1 = await InvoiceItem.create({
      invoice_id: inv.id,
      name: "Product Action Item 1",
      hsCode: "1001.10.00",
      quantity: 5,
      rate: 18,
      unitPrice: 100,
      totalValues: 500,
    });

    console.log(`✅ Created test posted invoice ID ${inv.id} (${inv.fbr_invoice_number})`);

    // 2. Simulate DELETE action logging
    const actionDateStr = new Date().toISOString().replace("T", " ").slice(0, 19);
    const deleteLog = await InvoiceActionLog.create({
      original_invoice_id: inv.id,
      action_type: "DELETE",
      invoice_number: inv.invoice_number,
      fbr_invoice_number: inv.fbr_invoice_number,
      system_invoice_id: inv.system_invoice_id,
      status: inv.status,
      buyer_name: inv.buyerBusinessName,
      buyer_ntn: inv.buyerNTNCNIC,
      total_amount: 500,
      total_items: 1,
      performed_by_email: "testadmin@company.com",
      action_date: actionDateStr,
      invoice_snapshot: JSON.stringify(inv),
      items_snapshot: JSON.stringify([item1]),
    });

    await InvoiceActionItem.create({
      action_log_id: deleteLog.id,
      original_item_id: item1.id,
      original_invoice_id: inv.id,
      item_name: item1.name,
      hs_code: item1.hsCode,
      quantity: 5,
      rate: 18,
      unit_price: 100,
      total_values: 500,
    });

    console.log(`✅ Created DELETE log record ID ${deleteLog.id}`);

    // 3. Verify querying action logs with association
    const retrievedLog = await InvoiceActionLog.findOne({
      where: { id: deleteLog.id },
      include: [InvoiceActionItem],
    });

    if (
      retrievedLog &&
      retrievedLog.action_type === "DELETE" &&
      retrievedLog.InvoiceActionItems.length === 1
    ) {
      console.log("✅ Successfully retrieved DELETE action log with associated items!");
    } else {
      throw new Error("Failed to retrieve action log with items!");
    }

    // Clean up test records
    await InvoiceActionItem.destroy({ where: { action_log_id: deleteLog.id } });
    await InvoiceActionLog.destroy({ where: { id: deleteLog.id } });
    await InvoiceItem.destroy({ where: { invoice_id: inv.id } });
    await Invoice.destroy({ where: { id: inv.id } });

    console.log("\n🎉 ALL INVOICE ACTION LOGS TESTS PASSED SUCCESSFULLY!");
  } catch (err) {
    console.error("❌ Action logs test failed:", err);
  } finally {
    await masterSequelize.close();
  }
}

runActionLogsTests();
