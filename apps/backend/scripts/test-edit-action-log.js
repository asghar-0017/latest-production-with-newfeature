import { masterSequelize } from "../src/config/mysql.js";
import { createInvoiceModel } from "../src/model/mysql/tenant/Invoice.js";
import { createInvoiceItemModel } from "../src/model/mysql/tenant/InvoiceItem.js";
import { createInvoiceActionLogModel } from "../src/model/mysql/tenant/InvoiceActionLog.js";
import { createInvoiceActionItemModel } from "../src/model/mysql/tenant/InvoiceActionItem.js";

async function testEditActionLogging() {
  console.log("🧪 Testing Posted Invoice EDIT Action Logging...\n");

  const Invoice = createInvoiceModel(masterSequelize);
  const InvoiceItem = createInvoiceItemModel(masterSequelize);
  const InvoiceActionLog = createInvoiceActionLogModel(masterSequelize);
  const InvoiceActionItem = createInvoiceActionItemModel(masterSequelize);

  InvoiceActionLog.hasMany(InvoiceActionItem, { foreignKey: "action_log_id" });
  InvoiceActionItem.belongsTo(InvoiceActionLog, { foreignKey: "action_log_id" });

  try {
    await masterSequelize.sync();

    const testId = Date.now();
    const invNumber = `EDIT_LOG_TEST_${testId}`;

    // 1. Create dummy posted invoice
    const inv = await Invoice.create({
      invoice_number: invNumber,
      fbr_invoice_number: `FBR_EDIT_${testId}`,
      system_invoice_id: `SYS_EDIT_${testId}`,
      status: "posted",
      submittedDate: new Date(),
      isLocked: false,
      buyerBusinessName: "Original Buyer Name",
      buyerNTNCNIC: "11223344",
      totalAmount: 1500,
    });

    const item1 = await InvoiceItem.create({
      invoice_id: inv.id,
      name: "Edited Product Item 1",
      hsCode: "1003.30.00",
      quantity: 10,
      rate: 18,
      unitPrice: 150,
      totalValues: 1500,
    });

    console.log(`✅ Created test posted invoice ID ${inv.id} (${invNumber})`);

    // 2. Simulate EDIT action log creation
    const actionDateStr = new Date().toISOString().replace("T", " ").slice(0, 19);
    const editLog = await InvoiceActionLog.create({
      original_invoice_id: inv.id,
      action_type: "EDIT",
      invoice_number: inv.invoice_number,
      fbr_invoice_number: inv.fbr_invoice_number,
      system_invoice_id: inv.system_invoice_id,
      status: inv.status,
      buyer_name: "Updated Buyer Business Name",
      buyer_ntn: inv.buyerNTNCNIC,
      total_amount: 1500,
      total_items: 1,
      performed_by_email: "editor@company.com",
      action_date: actionDateStr,
      invoice_snapshot: JSON.stringify({ ...inv.toJSON(), buyerBusinessName: "Updated Buyer Business Name" }),
      items_snapshot: JSON.stringify([item1.toJSON()]),
    });

    await InvoiceActionItem.create({
      action_log_id: editLog.id,
      original_item_id: item1.id,
      original_invoice_id: inv.id,
      item_name: item1.name,
      hs_code: item1.hsCode,
      quantity: 10,
      rate: 18,
      unit_price: 150,
      total_values: 1500,
    });

    console.log(`✅ Created EDIT log record ID ${editLog.id}`);

    // 3. Verify retrieved log
    const retrievedLog = await InvoiceActionLog.findOne({
      where: { id: editLog.id },
      include: [InvoiceActionItem],
    });

    if (
      retrievedLog &&
      retrievedLog.action_type === "EDIT" &&
      retrievedLog.InvoiceActionItems.length === 1
    ) {
      console.log("✅ Verified EDIT action log entry and items snapshot in database!");
    } else {
      throw new Error("EDIT log verification failed!");
    }

    // Cleanup
    await InvoiceActionItem.destroy({ where: { action_log_id: editLog.id } });
    await InvoiceActionLog.destroy({ where: { id: editLog.id } });
    await InvoiceItem.destroy({ where: { invoice_id: inv.id } });
    await Invoice.destroy({ where: { id: inv.id } });

    console.log("\n🎉 ALL EDIT ACTION LOG TESTS PASSED SUCCESSFULLY!");
  } catch (err) {
    console.error("❌ EDIT action log test failed:", err);
  } finally {
    await masterSequelize.close();
  }
}

testEditActionLogging();
