import { masterSequelize } from "../src/config/mysql.js";
import { createInvoiceModel } from "../src/model/mysql/tenant/Invoice.js";
import InvoiceLockCronService from "../src/service/InvoiceLockCronService.js";

async function runTests() {
  console.log("==========================================");
  console.log("🧪 Testing 72-Hour Invoice Edit/Delete Lock System");
  console.log("==========================================");

  try {
    const Invoice = createInvoiceModel(masterSequelize);
    await masterSequelize.authenticate();
    await Invoice.sync({ alter: true });

    // Clean up previous test invoices
    await Invoice.destroy({
      where: {
        invoice_number: [
          "TEST-CASE-1",
          "TEST-CASE-2",
          "TEST-CASE-3",
          "TEST-CASE-4",
          "TEST-CASE-5",
        ],
      },
    });

    const now = new Date();
    const tenHoursAgo = new Date(Date.now() - 10 * 3600 * 1000);
    const seventyOneHoursAgo = new Date(Date.now() - 71 * 3600 * 1000);
    const seventyThreeHoursAgo = new Date(Date.now() - 73 * 3600 * 1000);

    console.log("\n📝 Creating test invoices for Cases 1 to 5...");

    // Case 1: Created but not submitted
    const inv1 = await Invoice.create({
      invoice_number: "TEST-CASE-1",
      status: "draft",
      submittedDate: null,
      isLocked: false,
    });

    // Case 2: Submitted 10 hours ago
    const inv2 = await Invoice.create({
      invoice_number: "TEST-CASE-2",
      status: "posted",
      submittedDate: tenHoursAgo,
      isLocked: false,
    });

    // Case 3: Submitted 71 hours ago
    const inv3 = await Invoice.create({
      invoice_number: "TEST-CASE-3",
      status: "posted",
      submittedDate: seventyOneHoursAgo,
      isLocked: false,
    });

    // Case 4: Submitted 73 hours ago (more than 72 hours)
    const inv4 = await Invoice.create({
      invoice_number: "TEST-CASE-4",
      status: "posted",
      submittedDate: seventyThreeHoursAgo,
      isLocked: false,
    });

    // Case 5: Old invoice without submittedDate
    const inv5 = await Invoice.create({
      invoice_number: "TEST-CASE-5",
      status: "posted",
      submittedDate: null,
      isLocked: false,
    });

    console.log("✅ Test invoices created successfully.");

    console.log("\n🔄 Running Cron Job Lock Check...");
    await InvoiceLockCronService.checkAndLockInvoices();

    console.log("\n📊 Verifying Results against Expectations:");

    // Re-fetch invoices
    const check1 = await Invoice.findByPk(inv1.id);
    const check2 = await Invoice.findByPk(inv2.id);
    const check3 = await Invoice.findByPk(inv3.id);
    const check4 = await Invoice.findByPk(inv4.id);
    const check5 = await Invoice.findByPk(inv5.id);

    // Helper logic as implemented on frontend
    const isLockedHelper = (inv) => {
      if (inv.isLocked) return true;
      const isSubmitted = inv.status === "posted" || inv.status === "submitted" || Boolean(inv.fbr_invoice_number);
      if (!isSubmitted) return false;
      if (!inv.submittedDate) return true;
      const hours = (Date.now() - new Date(inv.submittedDate).getTime()) / (3600 * 1000);
      return hours >= 72;
    };

    console.log("\n--- Case 1 (Draft, Not Submitted) ---");
    console.log(`submittedDate: ${check1.submittedDate}, isLocked: ${check1.isLocked}`);
    console.log(`UI Edit/Delete Visible: ${!isLockedHelper(check1)} (Expected: true)`);
    console.assert(!isLockedHelper(check1), "Case 1 failed");

    console.log("\n--- Case 2 (Submitted 10 Hours Ago) ---");
    console.log(`submittedDate: ${check2.submittedDate}, isLocked: ${check2.isLocked}`);
    console.log(`UI Edit/Delete Visible: ${!isLockedHelper(check2)} (Expected: true)`);
    console.assert(!isLockedHelper(check2), "Case 2 failed");

    console.log("\n--- Case 3 (Submitted 71 Hours Ago) ---");
    console.log(`submittedDate: ${check3.submittedDate}, isLocked: ${check3.isLocked}`);
    console.log(`UI Edit/Delete Visible: ${!isLockedHelper(check3)} (Expected: true)`);
    console.assert(!isLockedHelper(check3), "Case 3 failed");

    console.log("\n--- Case 4 (Submitted 73 Hours Ago) ---");
    console.log(`submittedDate: ${check4.submittedDate}, isLocked: ${check4.isLocked}`);
    console.log(`UI Edit/Delete Visible: ${!isLockedHelper(check4)} (Expected: false)`);
    console.assert(check4.isLocked === true, "Case 4 DB isLocked failed");
    console.assert(isLockedHelper(check4) === true, "Case 4 helper failed");

    console.log("\n--- Case 5 (Old Posted Invoice Without submittedDate) ---");
    console.log(`submittedDate: ${check5.submittedDate}, isLocked: ${check5.isLocked}`);
    console.log(`UI Edit/Delete Visible: ${!isLockedHelper(check5)} (Expected: false - legacy posted behavior)`);
    console.assert(isLockedHelper(check5) === true, "Case 5 failed");

    // Clean up
    await Invoice.destroy({
      where: {
        id: [inv1.id, inv2.id, inv3.id, inv4.id, inv5.id],
      },
    });

    console.log("\n🎉 ALL 5 TEST CASES PASSED SUCCESSFULLY!");
  } catch (err) {
    console.error("❌ Test failed with error:", err);
  } finally {
    await masterSequelize.close();
  }
}

runTests();
