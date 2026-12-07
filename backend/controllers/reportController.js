const mongoose = require('mongoose');
const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const Expense = require('../models/Expense');
const Product = require('../models/Product');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

/**
 * Builds MongoDB date range filter object from startDate & endDate query strings.
 */
const buildDateRange = (startDate, endDate) => {
  if (!startDate && !endDate) return null;
  const range = {};
  if (startDate) range.$gte = new Date(startDate);
  if (endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    range.$lte = end;
  }
  return range;
};

/**
 * @desc    Comprehensive Admin Reports & Profit Analytics
 *          Supports date range filtering, category filtering, and daily/weekly/monthly granularity.
 * @route   GET /api/reports/overview
 * @access  Private (ADMIN only)
 */
const getReportsOverview = async (req, res, next) => {
  try {
    const {
      startDate = '',
      endDate = '',
      category = '',
      granularity = 'daily',
    } = req.query;

    const dateRange = buildDateRange(startDate, endDate);

    const saleMatch = { status: 'COMPLETED' };
    if (dateRange) saleMatch.saleDate = dateRange;

    const purchaseMatch = {};
    if (dateRange) purchaseMatch.purchaseDate = dateRange;

    const expenseMatch = {};
    if (dateRange) expenseMatch.expenseDate = dateRange;

    const stockFilter = { isActive: true };
    if (category && mongoose.isValidObjectId(category)) {
      stockFilter.category = new mongoose.Types.ObjectId(category);
    }

    const dateFormat =
      granularity === 'monthly'
        ? '%Y-%m'
        : granularity === 'weekly'
        ? '%G-W%V'
        : '%Y-%m-%d';

    // Top products pipeline supports optional category filter via $lookup
    const topProductsPipeline = [
      { $match: saleMatch },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'productDoc',
        },
      },
      { $unwind: { path: '$productDoc', preserveNullAndEmptyArrays: true } },
    ];

    if (category && mongoose.isValidObjectId(category)) {
      topProductsPipeline.push({
        $match: { 'productDoc.category': new mongoose.Types.ObjectId(category) },
      });
    }

    topProductsPipeline.push(
      {
        $group: {
          _id: '$items.product',
          productName: { $first: '$items.productName' },
          sku: { $first: '$items.sku' },
          quantitySold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.lineTotal' },
          cogs: { $sum: { $multiply: ['$items.purchaseCostAtSale', '$items.quantity'] } },
        },
      },
      { $sort: { quantitySold: -1, revenue: -1 } },
      { $limit: 20 }
    );

    const [
      profitAgg,
      salesTrendAgg,
      staffSalesAgg,
      topProductsAgg,
      purchasesList,
      purchaseSummaryAgg,
      expensesList,
      expenseSummaryAgg,
      expenseByCategoryAgg,
      lowStockProducts,
      outOfStockProducts,
    ] = await Promise.all([
      // 1. Revenue & historical COGS
      Sale.aggregate([
        { $match: saleMatch },
        {
          $project: {
            finalAmount: 1,
            saleCogs: {
              $sum: {
                $map: {
                  input: '$items',
                  as: 'it',
                  in: { $multiply: ['$$it.purchaseCostAtSale', '$$it.quantity'] },
                },
              },
            },
          },
        },
        {
          $group: {
            _id: null,
            revenue: { $sum: '$finalAmount' },
            cogs: { $sum: '$saleCogs' },
            completedSalesCount: { $sum: 1 },
          },
        },
      ]),
      // 2. Daily / Weekly / Monthly Sales Trend
      Sale.aggregate([
        { $match: saleMatch },
        {
          $project: {
            saleDate: 1,
            finalAmount: 1,
            saleCogs: {
              $sum: {
                $map: {
                  input: '$items',
                  as: 'it',
                  in: { $multiply: ['$$it.purchaseCostAtSale', '$$it.quantity'] },
                },
              },
            },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: dateFormat, date: '$saleDate' } },
            revenue: { $sum: '$finalAmount' },
            cogs: { $sum: '$saleCogs' },
            billsCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      // 3. Staff-Wise Sales Report
      Sale.aggregate([
        { $match: saleMatch },
        {
          $group: {
            _id: '$staff',
            staffName: { $first: '$staffName' },
            billsCount: { $sum: 1 },
            totalRevenue: { $sum: '$finalAmount' },
          },
        },
        { $sort: { totalRevenue: -1 } },
      ]),
      // 4. Top Selling Products
      Sale.aggregate(topProductsPipeline),
      // 5. Purchases Report
      Purchase.find(purchaseMatch)
        .populate('supplier', 'supplierName companyName')
        .sort({ purchaseDate: -1 })
        .limit(100),
      Purchase.aggregate([
        { $match: purchaseMatch },
        { $group: { _id: null, totalAmount: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
      ]),
      // 6. Expenses Report
      Expense.find(expenseMatch).sort({ expenseDate: -1 }).limit(100),
      Expense.aggregate([
        { $match: expenseMatch },
        { $group: { _id: null, totalAmount: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: expenseMatch },
        { $group: { _id: '$category', totalAmount: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { totalAmount: -1 } },
      ]),
      // 7. Low Stock & Out of Stock Reports
      Product.find({
        ...stockFilter,
        $expr: { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStockLevel'] }] },
      })
        .populate('category', 'name')
        .sort({ stock: 1 }),
      Product.find({ ...stockFilter, stock: 0 })
        .populate('category', 'name')
        .sort({ name: 1 }),
    ]);

    const profitRow = profitAgg[0] || { revenue: 0, cogs: 0, completedSalesCount: 0 };
    const purchaseSummary = purchaseSummaryAgg[0] || { totalAmount: 0, count: 0 };
    const expenseSummary = expenseSummaryAgg[0] || { totalAmount: 0, count: 0 };

    const revenue = round2(profitRow.revenue);
    const cogs = round2(profitRow.cogs);
    const grossProfit = round2(revenue - cogs);
    const operatingExpenses = round2(expenseSummary.totalAmount);
    const estimatedNetProfit = round2(grossProfit - operatingExpenses);

    res.status(200).json({
      success: true,
      filters: { startDate, endDate, category, granularity },
      profitReport: {
        revenue,
        cogs,
        grossProfit,
        operatingExpenses,
        estimatedNetProfit,
        completedSalesCount: profitRow.completedSalesCount,
      },
      salesTrend: salesTrendAgg.map((row) => ({
        period: row._id,
        revenue: round2(row.revenue),
        cogs: round2(row.cogs),
        grossProfit: round2(row.revenue - row.cogs),
        billsCount: row.billsCount,
      })),
      staffSales: staffSalesAgg.map((s) => ({
        staffId: s._id,
        staffName: s.staffName,
        billsCount: s.billsCount,
        totalRevenue: round2(s.totalRevenue),
      })),
      topSellingProducts: topProductsAgg.map((p) => ({
        productId: p._id,
        productName: p.productName,
        sku: p.sku,
        quantitySold: p.quantitySold,
        revenue: round2(p.revenue),
        grossProfit: round2(p.revenue - p.cogs),
      })),
      purchaseReport: {
        summary: {
          totalAmount: round2(purchaseSummary.totalAmount),
          count: purchaseSummary.count,
        },
        records: purchasesList,
      },
      expenseReport: {
        summary: {
          totalAmount: operatingExpenses,
          count: expenseSummary.count,
        },
        byCategory: expenseByCategoryAgg.map((c) => ({
          category: c._id,
          totalAmount: round2(c.totalAmount),
          count: c.count,
        })),
        records: expensesList,
      },
      stockReport: {
        lowStockProducts,
        outOfStockProducts,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getReportsOverview };
