const router      = require('express').Router()
const Category    = require('../models/Category')
const Product     = require('../models/Product')
const requireAuth = require('../middleware/auth')
const { cacheMiddleware, bust } = require('../utils/cache')

const CACHE_TTL = 120 // 2 minutes

// ── PUBLIC ────────────────────────────────────────────────────────────────────

// GET /api/categories
router.get('/', cacheMiddleware('categories', CACHE_TTL), async (req, res) => {
  try {
    const { featured, limit } = req.query
    const filter = featured === 'true' ? { featured: true } : {}

    const categories = await Category.find(filter)
      .sort({ sortOrder: 1, createdAt: -1 })
      .limit(limit ? parseInt(limit) : 0)

    const withCounts = await Promise.all(categories.map(async (cat) => {
      const count = await Product.countDocuments({ categoryId: cat._id })
      return { ...cat.toObject(), productCount: count }
    }))

    res.json(withCounts)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// GET /api/categories/:slug
// NOTE: must be defined AFTER /admin routes to avoid slug catching "admin"
router.get('/:slug', cacheMiddleware('categories', CACHE_TTL), async (req, res) => {
  try {
    const cat = await Category.findOne({ slug: req.params.slug })
    if (!cat) return res.status(404).json({ error: 'Category not found' })
    const count = await Product.countDocuments({ categoryId: cat._id })
    res.json({ ...cat.toObject(), productCount: count })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// ── ADMIN ─────────────────────────────────────────────────────────────────────

// GET /api/categories/admin/all
router.get('/admin/all', requireAuth, async (req, res) => {
  try {
    const cats = await Category.find().sort({ sortOrder: 1, createdAt: -1 })
    const withCounts = await Promise.all(cats.map(async (cat) => {
      const count = await Product.countDocuments({ categoryId: cat._id })
      return { ...cat.toObject(), productCount: count }
    }))
    res.json(withCounts)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// POST /api/categories/admin
router.post('/admin', requireAuth, async (req, res) => {
  try {
    const { name, description, coverImage, sortOrder, featured } = req.body
    if (!name) return res.status(400).json({ error: 'Name is required' })
    const cat = await Category.create({ name, description, coverImage, sortOrder, featured })
    bust('categories')
    res.status(201).json(cat)
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'A category with this name already exists' })
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/categories/admin/:id
router.patch('/admin/:id', requireAuth, async (req, res) => {
  try {
    const cat = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!cat) return res.status(404).json({ error: 'Not found' })
    bust('categories')
    res.json(cat)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// DELETE /api/categories/admin/:id
router.delete('/admin/:id', requireAuth, async (req, res) => {
  try {
    await Product.deleteMany({ categoryId: req.params.id })
    await Category.findByIdAndDelete(req.params.id)
    bust('categories')
    bust('products')
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
