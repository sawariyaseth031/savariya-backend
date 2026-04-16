const router      = require('express').Router()
const Category    = require('../models/Category')
const Product     = require('../models/Product')
const Enquiry     = require('../models/Enquiry')
const requireAuth = require('../middleware/auth')

// GET /api/admin/stats
router.get('/stats', requireAuth, async (req, res) => {
  try {
    const [totalCategories, totalProducts, featured, totalEnquiries, unreadEnquiries, recentProducts] =
      await Promise.all([
        Category.countDocuments(),
        Product.countDocuments(),
        Product.countDocuments({ featured: true }),
        Enquiry.countDocuments(),
        Enquiry.countDocuments({ read: false }),
        Product.find()
          .populate('categoryId', 'name')
          .sort({ createdAt: -1 })
          .limit(5)
          .then(list => list.map(p => ({
            _id:          p._id,
            name:         p.name,
            slug:         p.slug,
            categoryName: p.categoryId?.name,
            createdAt:    p.createdAt,
          }))),
      ])

    res.json({ totalCategories, totalProducts, featured, totalEnquiries, unreadEnquiries, recentProducts })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
