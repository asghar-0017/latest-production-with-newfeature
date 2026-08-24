import { DataTypes } from "sequelize";

export const createInvoiceActionItemModel = (sequelize) => {
  return sequelize.define(
    "InvoiceActionItem",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      action_log_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      original_item_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      original_invoice_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      item_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      hs_code: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      product_description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      quantity: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0,
      },
      uom: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      rate: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      unit_price: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      value_sales_excluding_st: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      fixed_notified_value_or_retail_price: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      total_values: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      sales_tax: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      sales_tax_withheld_at_source: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      extra_tax: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      further_tax: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      sro_schedule_no: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      sro_item_serial_no: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      fed_payable: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      advance_income_tax: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      discount: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 0,
      },
      sale_type: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      bill_of_lading_uom: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      isDeleted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      tableName: "invoice_action_items",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );
};
