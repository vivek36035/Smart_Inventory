const Product = require('../models/Product');
const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const Expense = require('../models/Expense');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

/**
 * @desc    Get live Admin Dashboard KPIs, charts, low stock alerts, and recent sales
 * @route   GET /api/dashboard/admin
 * @access  Private (ADMIN only)
 */
const getAdminDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

    const fourteenDaysAgo = new Date(startOfToday);
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);

    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);

    const [
      inventoryAgg,
      lowStockList,
      outOfStockList,
      todaySalesAgg,
      monthlySalesAgg,
      allSalesProfitAgg,
      purchaseAgg,
      expenseAgg,
      dailySalesChartAgg,
      monthlySalesChartAgg,
      topProductsAgg,
      recentSales,
    ] = await Promise.all([
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
            totalProducts: { $sum: 1 },
            totalAvailableStock: { $sum: '$stock' },
            outOfStockCount: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } },
            lowStockCount: {
              $sum: {
                $cond: [
                  { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStockLevel'] }] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
      Product.find({
        isActive: true,
        $expr: { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStockLevel'] }] },
      })
        .select('name sku stock minStockLevel unit')
        .sort({ stock: 1 })
        .limit(8),
      Product.find({ isActive: true, stock: 0 })
        .select('name sku stock minStockLevel unit')
        .sort({ name: 1 })
        .limit(8),
      Sale.aggregate([
        { $match: { status: 'COMPLETED', saleDate: { $gte: startOfToday } } },
        { $group: { _id: null, revenue: { $sum: '$finalAmount' }, count: { $sum: 1 } } },
      ]),
      Sale.aggregate([
        { $match: { status: 'COMPLETED', saleDate: { $gte: startOfMonth } } },
        { $group: { _id: null, revenue: { $sum: '$finalAmount' }, count: { $sum: 1 } } },
      ]),
      // Calculate lifetime Revenue & COGS using purchaseCostAtSale snapshot
      Sale.aggregate([
        { $match: { status: 'COMPLETED' } },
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
            totalRevenue: { $sum: '$finalAmount' },
            totalCogs: { $sum: '$saleCogs' },
            totalSalesCount: { $sum: 1 },
          },
        },
      ]),
      Purchase.aggregate([
        { $group: { _id: null, totalPurchases: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $group: { _id: null, totalExpenses: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      // Daily sales chart (last 14 days)
      Sale.aggregate([
        { $match: { status: 'COMPLETED', saleDate: { $gte: fourteenDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$saleDate' } },
            revenue: { $sum: '$finalAmount' },
            bills: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      // Monthly sales chart (last 6 months)
      Sale.aggregate([
        { $match: { status: 'COMPLETED', saleDate: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$saleDate' } },
            revenue: { $sum: '$finalAmount' },
            bills: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      // Top selling products
      Sale.aggregate([
        { $match: { status: 'COMPLETED' } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            productName: { $first: '$items.productName' },
            sku: { $first: '$items.sku' },
            quantitySold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.lineTotal' },
          },
        },
        { $sort: { quantitySold: -1, revenue: -1 } },
        { $limit: 5 },
      ]),
      Sale.find({ status: 'COMPLETED' })
        .select('invoiceNumber saleDate finalAmount staffName paymentMethod')
        .sort({ saleDate: -1 })
        .limit(8),
    ]);

    const inv = inventoryAgg[0] || {
      totalProducts: 0,
      totalAvailableStock: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
    };
    const todaySales = todaySalesAgg[0] || { revenue: 0, count: 0 };
    const monthlySales = monthlySalesAgg[0] || { revenue: 0, count: 0 };
    const profitStats = allSalesProfitAgg[0] || {
      totalRevenue: 0,
      totalCogs: 0,
      totalSalesCount: 0,
    };
    const purchaseStats = purchaseAgg[0] || { totalPurchases: 0, count: 0 };
    const expenseStats = expenseAgg[0] || { totalExpenses: 0, count: 0 };

    const grossProfit = round2(profitStats.totalRevenue - profitStats.totalCogs);
    const estimatedNetProfit = round2(grossProfit - expenseStats.totalExpenses);

    // Fill missing days in 14-day daily chart so X-axis is continuous
    const dailyMap = new Map(dailySalesChartAgg.map((d) => [d._id, d]));
    const dailySalesChart = [];
    for (let i = 0; i < 14; i += 1) {
      const dt = new Date(fourteenDaysAgo);
      dt.setDate(fourteenDaysAgo.getDate() + i);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
        dt.getDate()
      ).padStart(2, '0')}`;
      const found = dailyMap.get(key);
      dailySalesChart.push({
        date: key.slice(5), // MM-DD
        fullDate: key,
        revenue: round2(found?.revenue || 0),
        bills: found?.bills || 0,
      });
    }

    // Fill missing months in 6-month chart
    const monthlyMap = new Map(monthlySalesChartAgg.map((m) => [m._id, m]));
    const monthlyRevenueChart = [];
    for (let i = 0; i < 6; i += 1) {
      const dt = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      const found = monthlyMap.get(key);
      monthlyRevenueChart.push({
        month: label,
        revenue: round2(found?.revenue || 0),
        bills: found?.bills || 0,
      });
    }

    res.status(200).json({
      success: true,
      kpis: {
        totalProducts: inv.totalProducts,
        totalAvailableStock: inv.totalAvailableStock,
        lowStockCount: inv.lowStockCount,
        outOfStockCount: inv.outOfStockCount,
        todaySales: round2(todaySales.revenue),
        todayBillsCount: todaySales.count,
        monthlyRevenue: round2(monthlySales.revenue),
        monthlyBillsCount: monthlySales.count,
        totalPurchases: round2(purchaseStats.totalPurchases),
        totalPurchasesCount: purchaseStats.count,
        totalExpenses: round2(expenseStats.totalExpenses),
        totalRevenue: round2(profitStats.totalRevenue),
        totalCogs: round2(profitStats.totalCogs),
        grossProfit,
        estimatedProfit: estimatedNetProfit,
      },
      charts: {
        dailySales: dailySalesChart,
        monthlyRevenue: monthlyRevenueChart,
        topSellingProducts: topProductsAgg.map((p) => ({
          ...p,
          revenue: round2(p.revenue),
        })),
      },
      alerts: {
        lowStockProducts: lowStockList,
        outOfStockProducts: outOfStockList,
      },
      recentSales,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get Staff Dashboard stats (scoped to logged-in Staff user's sales + shop stock overview)
 * @route   GET /api/dashboard/staff
 * @access  Private (ADMIN, STAFF)
 */
const getStaffDashboard = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

    const [todayAgg, monthAgg, inventoryAgg, recentSales] = await Promise.all([
      Sale.aggregate([
        {
          $match: {
            staff: req.user._id,
            status: 'COMPLETED',
            saleDate: { $gte: startOfToday },
          },
        },
        { $group: { _id: null, amount: { $sum: '$finalAmount' }, bills: { $sum: 1 } } },
      ]),
      Sale.aggregate([
        {
          $match: {
            staff: req.user._id,
            status: 'COMPLETED',
            saleDate: { $gte: startOfMonth },
          },
        },
        { $group: { _id: null, amount: { $sum: '$finalAmount' }, bills: { $sum: 1 } } },
      ]),
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
            totalProducts: { $sum: 1 },
            lowStockCount: {
              $sum: {
                $cond: [
                  { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStockLevel'] }] },
                  1,
                  0,
                ],
              },
            },
            outOfStockCount: { $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] } },
          },
        },
      ]),
      Sale.find({ staff: req.user._id })
        .select('invoiceNumber saleDate finalAmount status paymentMethod customerName')
        .sort({ saleDate: -1 })
        .limit(6),
    ]);

    const today = todayAgg[0] || { amount: 0, bills: 0 };
    const month = monthAgg[0] || { amount: 0, bills: 0 };
    const inv = inventoryAgg[0] || {
      totalProducts: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
    };

    res.status(200).json({
      success: true,
      kpis: {
        todaySalesAmount: round2(today.amount),
        todayBillsCount: today.bills,
        monthlySalesAmount: round2(month.amount),
        monthlyBillsCount: month.bills,
        totalProducts: inv.totalProducts,
        lowStockCount: inv.lowStockCount,
        outOfStockCount: inv.outOfStockCount,
      },
      recentSales,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminDashboard,
  getStaffDashboard,
};
