const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Get all suppliers with search & purchase summary stats
 * @route   GET /api/suppliers
 * @access  Private (ADMIN only)
 */
const getSuppliers = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const filter = {};

    if (search.trim()) {
      const safe = escapeRegex(search.trim());
      filter.$or = [
        { supplierName: { $regex: safe, $options: 'i' } },
        { companyName: { $regex: safe, $options: 'i' } },
        { phone: { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } },
      ];
    }

    const [suppliers, purchaseStats] = await Promise.all([
      Supplier.find(filter).sort({ createdAt: -1 }).lean(),
      Purchase.aggregate([
        {
          $group: {
            _id: '$supplier',
            purchaseCount: { $sum: 1 },
            totalPurchasedAmount: { $sum: '$totalAmount' },
          },
        },
      ]),
    ]);

    const statsMap = new Map(purchaseStats.map((s) => [String(s._id), s]));

    const enriched = suppliers.map((sup) => {
      const st = statsMap.get(String(sup._id));
      return {
        ...sup,
        purchaseCount: st?.purchaseCount || 0,
        totalPurchasedAmount: st?.totalPurchasedAmount || 0,
      };
    });

    res.status(200).json({
      success: true,
      count: enriched.length,
      suppliers: enriched,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single supplier details + full purchase history
 * @route   GET /api/suppliers/:id
 * @access  Private (ADMIN only)
 */
const getSupplierById = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) {
      res.status(404);
      return next(new Error('Supplier not found.'));
    }

    const purchases = await Purchase.find({ supplier: supplier._id })
      .sort({ purchaseDate: -1, createdAt: -1 })
      .populate('createdBy', 'fullName');

    res.status(200).json({
      success: true,
      supplier,
      purchases,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new supplier
 * @route   POST /api/suppliers
 * @access  Private (ADMIN only)
 */
const createSupplier = async (req, res, next) => {
  try {
    const { supplierName, companyName, phone, email, address, notes } = req.body;

    const supplier = await Supplier.create({
      supplierName: supplierName.trim(),
      companyName: companyName || '',
      phone: phone.trim(),
      email: email || '',
      address: address || '',
      notes: notes || '',
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Supplier added successfully',
      supplier: { ...supplier.toObject(), purchaseCount: 0, totalPurchasedAmount: 0 },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update supplier details
 * @route   PUT /api/suppliers/:id
 * @access  Private (ADMIN only)
 */
const updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) {
      res.status(404);
      return next(new Error('Supplier not found.'));
    }

    const { supplierName, companyName, phone, email, address, notes, isActive } = req.body;

    if (supplierName !== undefined) supplier.supplierName = supplierName.trim();
    if (companyName !== undefined) supplier.companyName = companyName;
    if (phone !== undefined) supplier.phone = phone.trim();
    if (email !== undefined) supplier.email = email;
    if (address !== undefined) supplier.address = address;
    if (notes !== undefined) supplier.notes = notes;
    if (isActive !== undefined) supplier.isActive = isActive;

    const updated = await supplier.save();

    res.status(200).json({
      success: true,
      message: 'Supplier updated successfully',
      supplier: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Safely delete a supplier (blocked if linked to any purchase)
 * @route   DELETE /api/suppliers/:id
 * @access  Private (ADMIN only)
 */
const deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) {
      res.status(404);
      return next(new Error('Supplier not found.'));
    }

    const purchaseCount = await Purchase.countDocuments({ supplier: supplier._id });
    if (purchaseCount > 0) {
      res.status(400);
      return next(
        new Error(
          `Cannot delete "${supplier.supplierName}" because ${purchaseCount} purchase record(s) are linked to this supplier.`
        )
      );
    }

    await supplier.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Supplier deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};
