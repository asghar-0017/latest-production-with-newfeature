import { DataTypes } from "sequelize";

export const createInvoiceActionLogModel = (sequelize) => {
  return sequelize.define(
    "InvoiceActionLog",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      original_invoice_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      action_type: {
        type: DataTypes.STRING(20),
        allowNull: false, // 'DELETE' or 'EDIT'
      },
      invoice_number: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      fbr_invoice_number: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      system_invoice_id: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      buyer_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      buyer_ntn: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      total_amount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      total_items: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 0,
      },
      performed_by_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      performed_by_email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      performed_by_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      action_date: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      invoice_snapshot: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      items_snapshot: {
        type: DataTypes.TEXT("long"),
        allowNull: true,
      },
      isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      tableName: "invoice_action_logs",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );
};
