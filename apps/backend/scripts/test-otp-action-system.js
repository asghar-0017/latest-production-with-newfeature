import { masterSequelize } from "../src/config/mysql.js";
import ResetCode from "../src/model/mysql/ResetCode.js";
import sendActionOtpEmail from "../src/utils/sendActionOtpEmail.js";

async function runOtpTests() {
  console.log("🧪 Starting OTP Action Verification System Tests...\n");

  const testEmail = "testuser@example.com";
  const testOtp = "654321";

  try {
    // 1. Test ResetCode Model creation
    console.log("--- Test 1: Generate & Store 6-Digit OTP ---");
    await ResetCode.update(
      { is_used: true },
      { where: { email: testEmail, is_used: false } }
    );

    const newOtp = await ResetCode.create({
      email: testEmail,
      code: testOtp,
      expires_at: new Date(Date.now() + 10 * 60 * 1000),
      is_used: false,
    });

    console.log(`✅ Stored OTP ${newOtp.code} for ${newOtp.email} (ID: ${newOtp.id})`);

    // 2. Verify active OTP check
    console.log("\n--- Test 2: Verify Active OTP Lookup ---");
    const foundCode = await ResetCode.findOne({
      where: {
        email: testEmail,
        code: testOtp,
        is_used: false,
      },
    });

    if (foundCode && foundCode.code === testOtp) {
      console.log("✅ Active OTP lookup succeeded!");
    } else {
      throw new Error("Active OTP lookup failed!");
    }

    // 3. Mark OTP as used
    console.log("\n--- Test 3: Mark OTP as Used & Prevent Re-use ---");
    await foundCode.update({ is_used: true });

    const reusedCode = await ResetCode.findOne({
      where: {
        email: testEmail,
        code: testOtp,
        is_used: false,
      },
    });

    if (!reusedCode) {
      console.log("✅ Used OTP cannot be re-used! Verification blocked correctly.");
    } else {
      throw new Error("Used OTP was incorrectly found as active!");
    }

    // Clean up test data
    await ResetCode.destroy({ where: { email: testEmail } });

    console.log("\n🎉 ALL OTP ACTION SYSTEM TESTS PASSED SUCCESSFULLY!");
  } catch (err) {
    console.error("❌ OTP test failed:", err);
  } finally {
    await masterSequelize.close();
  }
}

runOtpTests();
