const mongoose = require('mongoose');

/**
 * StockTransaction Schema
 * Immutable audit ledger for every stock change (purchases, sales, adjustments, cancellations).
 */
const stockTransactionSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    transactionType: {
      type: String,
      required: true,
      enum: {
        values: ['PURCHASE', 'SALE', 'ADJUSTMENT', 'SALE_CANCELLATION'],
        message: 'Invalid stock transaction type',
      },
    },
    // Positive for stock added, negative for stock deducted
    quantityChanged: {
      type: Number,
      required: true,
    },
    previousStock: {
      type: Number,
      required: true,
      min: [0, 'Previous stock cannot be negative'],
    },
    newStock: {
      type: Number,
      required: true,
      min: [0, 'New stock cannot be negative'],
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    referenceModel: {
      type: String,
      enum: ['Purchase', 'Sale', 'Manual'],
      default: 'Manual',
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

stockTransactionSchema.index({ product: 1, date: -1 });
stockTransactionSchema.index({ transactionType: 1, date: -1 });
stockTransactionSchema.index({ referenceId: 1 });

module.exports = mongoose.model('StockTransaction', stockTransactionSchema);
