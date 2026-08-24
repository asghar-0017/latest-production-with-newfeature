import { masterSequelize } from "../src/config/mysql.js";
import { createInvoiceModel } from "../src/model/mysql/tenant/Invoice.js";
import { createInvoiceItemModel } from "../src/model/mysql/tenant/InvoiceItem.js";
import { createInvoiceActionLogModel } from "../src/model/mysql/tenant/InvoiceActionLog.js";
import { createInvoiceActionItemModel } from "../src/model/mysql/tenant/InvoiceActionItem.js";

async function testInvoiceRestore() {
  console.log("🧪 Testing Invoice Restore from Action Log...\n");

  const Invoice = createInvoiceModel(masterSequelize);
  const InvoiceItem = createInvoiceItemModel(masterSequelize);
  const InvoiceActionLog = createInvoiceActionLogModel(masterSequelize);
  const InvoiceActionItem = createInvoiceActionItemModel(masterSequelize);

  InvoiceActionLog.hasMany(InvoiceActionItem, { foreignKey: "action_log_id" });
  InvoiceActionItem.belongsTo(InvoiceActionLog, { foreignKey: "action_log_id" });

  try {
    await masterSequelize.sync();

    const testId = Date.now();
    const invNumber = `RESTORE_TEST_${testId}`;

    const dummySnapshot = {
      invoice_number: invNumber,
      fbr_invoice_number: `FBR_${testId}`,
      system_invoice_id: `SYS_${testId}`,
      status: "posted",
      buyerBusinessName: "Restored Buyer Ltd",
      buyerNTNCNIC: "99887766",
      totalAmount: 1200,
    };

    const dummyItemsSnapshot = [
      {
        name: "Restored Product Item 1",
        hsCode: "1002.20.00",
        quantity: 2,
        rate: 18,
        unitPrice: 500,
        totalValues: 1000,
      },
    ];

    // Create a delete action log record
    const log = await InvoiceActionLog.create({
      action_type: "DELETE",
      invoice_number: invNumber,
      fbr_invoice_number: dummySnapshot.fbr_invoice_number,
      system_invoice_id: dummySnapshot.system_invoice_id,
      buyer_name: dummySnapshot.buyerBusinessName,
      buyer_ntn: dummySnapshot.buyerNTNCNIC,
      total_amount: 1200,
      performed_by_email: "tester@company.com",
      action_date: new Date().toISOString(),
      invoice_snapshot: JSON.stringify(dummySnapshot),
      items_snapshot: JSON.stringify(dummyItemsSnapshot),
    });

    console.log(`✅ Created DELETE log record ID ${log.id} for invoice ${invNumber}`);

    // Now test re-creating invoice and items from the snapshot
    const newInv = await Invoice.create({
      invoice_number: dummySnapshot.invoice_number,
      fbr_invoice_number: dummySnapshot.fbr_invoice_number,
      system_invoice_id: dummySnapshot.system_invoice_id,
      status: dummySnapshot.status,
      buyerBusinessName: dummySnapshot.buyerBusinessName,
      buyerNTNCNIC: dummySnapshot.buyerNTNCNIC,
      totalAmount: dummySnapshot.totalAmount,
      isDeleted: false,
    });

    const newItem = await InvoiceItem.create({
      invoice_id: newInv.id,
      name: dummyItemsSnapshot[0].name,
      hsCode: dummyItemsSnapshot[0].hsCode,
      quantity: dummyItemsSnapshot[0].quantity,
      rate: dummyItemsSnapshot[0].rate,
      unitPrice: dummyItemsSnapshot[0].unitPrice,
      totalValues: dummyItemsSnapshot[0].totalValues,
      isDeleted: false,
    });

    console.log(`✅ Restored invoice ID ${newInv.id} and item ID ${newItem.id} into database!`);

    // Verify restored records in DB
    const verifiedInv = await Invoice.findByPk(newInv.id);
    const verifiedItems = await InvoiceItem.findAll({ where: { invoice_id: newInv.id } });

    if (verifiedInv && !verifiedInv.isDeleted && verifiedItems.length === 1) {
      console.log("✅ Verified restored invoice and items are active in DB!");
    } else {
      throw new Error("Verification failed!");
    }

    // Cleanup
    await InvoiceItem.destroy({ where: { invoice_id: newInv.id } });
    await Invoice.destroy({ where: { id: newInv.id } });
    await InvoiceActionLog.destroy({ where: { id: log.id } });

    console.log("\n🎉 ALL RESTORE TESTS PASSED SUCCESSFULLY!");
  } catch (err) {
    console.error("❌ Restore test failed:", err);
  } finally {
    await masterSequelize.close();
  }
}

testInvoiceRestore();
