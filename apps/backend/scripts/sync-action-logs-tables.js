import { masterSequelize, createTenantConnection } from "../src/config/mysql.js";
import Tenant from "../src/model/mysql/Tenant.js";
import { createInvoiceActionLogModel } from "../src/model/mysql/tenant/InvoiceActionLog.js";
import { createInvoiceActionItemModel } from "../src/model/mysql/tenant/InvoiceActionItem.js";

async function syncActionLogsTables() {
  console.log("🔄 Syncing invoice_action_logs and invoice_action_items tables across all tenant databases...\n");

  try {
    const tenants = await Tenant.findAll({ where: { is_active: true } });

    for (const tenant of tenants) {
      console.log(`Syncing database: ${tenant.database_name} (${tenant.seller_business_name})...`);
      const tenantDb = createTenantConnection(tenant.database_name);

      try {
        await tenantDb.authenticate();
        const InvoiceActionLog = createInvoiceActionLogModel(tenantDb);
        const InvoiceActionItem = createInvoiceActionItemModel(tenantDb);

        InvoiceActionLog.hasMany(InvoiceActionItem, { foreignKey: "action_log_id" });
        InvoiceActionItem.belongsTo(InvoiceActionLog, { foreignKey: "action_log_id" });

        await tenantDb.sync({ alter: true });
        console.log(`✅ Successfully synced action log tables for [${tenant.database_name}]`);
      } catch (err) {
        console.error(`❌ Error syncing database [${tenant.database_name}]:`, err.message);
      } finally {
        await tenantDb.close();
      }
    }

    console.log("\n🎉 All tenant database action log tables synced successfully!");
  } catch (error) {
    console.error("❌ Sync error:", error);
  } finally {
    await masterSequelize.close();
  }
}

syncActionLogsTables();
