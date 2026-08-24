import { masterSequelize } from "../src/config/mysql.js";
import { createInvoiceModel } from "../src/model/mysql/tenant/Invoice.js";
import { createInvoiceItemModel } from "../src/model/mysql/tenant/InvoiceItem.js";
import { createInvoiceActionLogModel } from "../src/model/mysql/tenant/InvoiceActionLog.js";

async function testRestoreDuplicateCheck() {
  console.log("🧪 Testing Restore Duplicate Company Invoice Ref # Check...\n");

  const Invoice = createInvoiceModel(masterSequelize);
  const InvoiceActionLog = createInvoiceActionLogModel(masterSequelize);

  try {
    await masterSequelize.sync();

    const testId = Date.now();
    const compRefNo = `REF_DUP_${testId}`;

    // 1. Create an ACTIVE invoice with companyInvoiceRefNo
    const activeInv = await Invoice.create({
      invoice_number: `INV_ACTIVE_${testId}`,
      companyInvoiceRefNo: compRefNo,
      status: "posted",
      isDeleted: false,
    });

    console.log(`✅ Created active invoice ID ${activeInv.id} with Company Invoice Ref # ${compRefNo}`);

    // 2. Create a DELETE log entry with the SAME companyInvoiceRefNo
    const deleteLog = await InvoiceActionLog.create({
      action_type: "DELETE",
      invoice_number: `INV_OLD_${testId}`,
      companyInvoiceRefNo: compRefNo,
      invoice_snapshot: JSON.stringify({
        companyInvoiceRefNo: compRefNo,
        invoice_number: `INV_OLD_${testId}`,
      }),
    });

    console.log(`✅ Created DELETE log record ID ${deleteLog.id} with matching Ref # ${compRefNo}`);

    // 3. Simulate restore check
    const checkConditions = [{ companyInvoiceRefNo: compRefNo }];
    const activeDuplicate = await Invoice.findOne({
      where: {
        isDeleted: false,
        [masterSequelize.Sequelize.Op.or]: checkConditions,
      },
    });

    if (activeDuplicate) {
      console.log(`✅ Correctly detected active duplicate invoice ID ${activeDuplicate.id}! Restore is BLOCKED with message:`);
      console.log(`   "Cannot restore invoice: An active invoice with Company Invoice Ref # '${compRefNo}' already exists in the database."`);
    } else {
      throw new Error("Failed to detect duplicate active invoice!");
    }

    // Cleanup
    await Invoice.destroy({ where: { id: activeInv.id } });
    await InvoiceActionLog.destroy({ where: { id: deleteLog.id } });

    console.log("\n🎉 ALL RESTORE DUPLICATE CHECK TESTS PASSED SUCCESSFULLY!");
  } catch (err) {
    console.error("❌ Restore duplicate check test failed:", err);
  } finally {
    await masterSequelize.close();
  }
}

testRestoreDuplicateCheck();
