const mongoose = require('mongoose');

/**
 * Product Schema
 * Stores inventory items with SKU uniqueness, pricing, stock levels, and unit info.
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [150, 'Product name cannot exceed 150 characters'],
    },
    sku: {
      type: String,
      uppercase: true,
      trim: true,
      default: '',
      maxlength: [50, 'SKU cannot exceed 50 characters'],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price is required'],
      min: [0, 'Purchase price cannot be negative'],
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price cannot be negative'],
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
    minStockLevel: {
      type: Number,
      required: true,
      default: 5,
      min: [0, 'Minimum stock level cannot be negative'],
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      enum: {
        values: ['piece', 'kg', 'gram', 'litre', 'ml', 'packet', 'box', 'dozen', 'bottle', 'other'],
        message: 'Unsupported product unit',
      },
      default: 'piece',
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for fast product search, category filtering, and low-stock queries
productSchema.index({ name: 'text', sku: 'text' });
productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ stock: 1, minStockLevel: 1 });

module.exports = mongoose.model('Product', productSchema);
