import cron from "node-cron";
import { Op } from "sequelize";
import Tenant from "../model/mysql/Tenant.js";
import TenantDatabaseService from "./TenantDatabaseService.js";
import { createInvoiceModel } from "../model/mysql/tenant/Invoice.js";
import { masterSequelize } from "../config/mysql.js";

class InvoiceLockCronService {
  constructor() {
    this.cronTask = null;
  }

  /**
   * Lock invoices older than 72 hours in a specific database
   */
  async lockExpiredInvoicesInDb(sequelize, InvoiceModel, dbName) {
    try {
      const seventyTwoHoursAgo = new Date(Date.now() - 72 * 60 * 60 * 1000);

      // 1. Lock posted invoices with submittedDate <= 72h ago
      const [affectedRows1] = await InvoiceModel.update(
        { isLocked: true },
        {
          where: {
            isDeleted: false,
            isLocked: false,
            status: { [Op.in]: ["posted", "submitted"] },
            submittedDate: {
              [Op.ne]: null,
              [Op.lte]: seventyTwoHoursAgo,
            },
          },
        }
      );

      // 2. Lock posted invoices where submittedDate is null but created_at <= 72h ago
      const [affectedRows2] = await InvoiceModel.update(
        { isLocked: true },
        {
          where: {
            isDeleted: false,
            isLocked: false,
            status: { [Op.in]: ["posted", "submitted"] },
            submittedDate: null,
            created_at: {
              [Op.ne]: null,
              [Op.lte]: seventyTwoHoursAgo,
            },
          },
        }
      );

      const totalLocked = affectedRows1 + affectedRows2;

      if (totalLocked > 0) {
        console.log(
          `🔒 [InvoiceLockCron] Locked ${totalLocked} invoice(s) older than 72 hours in database [${dbName}]`
        );
      }
      return totalLocked;
    } catch (error) {
      console.error(
        `❌ [InvoiceLockCron] Error locking invoices in database [${dbName}]:`,
        error.message
      );
      return 0;
    }
  }

  /**
   * Main execution check across master and all active tenant databases
   */
  async checkAndLockInvoices() {
    console.log("⏰ [InvoiceLockCron] Running hourly invoice 72-hour lock check...");
    let totalLocked = 0;

    try {
      // 1. Check Master DB invoices table
      const MasterInvoice = createInvoiceModel(masterSequelize);
      totalLocked += await this.lockExpiredInvoicesInDb(
        masterSequelize,
        MasterInvoice,
        "master"
      );

      // 2. Check all active tenant databases
      const tenants = await Tenant.findAll({
        where: { is_active: true },
        attributes: ["tenant_id", "database_name", "seller_business_name"],
      });

      for (const tenant of tenants) {
        try {
          const tenantDb = await TenantDatabaseService.getTenantDatabase(
            tenant.tenant_id
          );
          if (tenantDb && tenantDb.models && tenantDb.models.Invoice) {
            totalLocked += await this.lockExpiredInvoicesInDb(
              tenantDb.sequelize,
              tenantDb.models.Invoice,
              tenant.seller_business_name || tenant.database_name
            );
          }
        } catch (tenantErr) {
          console.error(
            `⚠️ [InvoiceLockCron] Failed to check tenant ${tenant.tenant_id}: ${tenantErr.message}`
          );
        }
      }

      console.log(
        `✅ [InvoiceLockCron] Hourly lock check completed. Total invoices locked in this run: ${totalLocked}`
      );
    } catch (error) {
      console.error("❌ [InvoiceLockCron] Error running lock check:", error.message);
    }
  }

  /**
   * Start the cron job schedule (every hour at minute 0)
   */
  start() {
    // Schedule to run every hour at minute 0: "0 * * * *"
    this.cronTask = cron.schedule("0 * * * *", async () => {
      await this.checkAndLockInvoices();
    });

    console.log("🚀 [InvoiceLockCron] Cron job scheduler initialized (running hourly at minute 0)");

    // Also run an immediate check on startup
    setTimeout(() => {
      this.checkAndLockInvoices().catch((err) =>
        console.error("❌ [InvoiceLockCron] Startup check error:", err)
      );
    }, 5000);
  }

  /**
   * Stop the cron job scheduler
   */
  stop() {
    if (this.cronTask) {
      this.cronTask.stop();
      console.log("🛑 [InvoiceLockCron] Cron job scheduler stopped");
    }
  }
}

export default new InvoiceLockCronService();
