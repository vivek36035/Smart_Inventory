const mongoose = require('mongoose');

/**
 * Expense Schema
 * Admin-only tracking of shop operating expenses (rent, electricity, transport, etc.).
 */
const expenseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      maxlength: [120, 'Expense title cannot exceed 120 characters'],
    },
    category: {
      type: String,
      required: [true, 'Expense category is required'],
      enum: {
        values: [
          'Shop Rent',
          'Electricity Bill',
          'Transport',
          'Maintenance',
          'Supplies',
          'Utilities',
          'Salaries',
          'Other',
        ],
        message: 'Invalid expense category',
      },
      default: 'Other',
    },
    amount: {
      type: Number,
      required: [true, 'Expense amount is required'],
      min: [0.01, 'Expense amount must be greater than 0'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [400, 'Description cannot exceed 400 characters'],
    },
    expenseDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Notes cannot exceed 300 characters'],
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

expenseSchema.index({ expenseDate: -1, category: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
