const router      = require('express').Router()
const mongoose    = require('mongoose')
const Product     = require('../models/Product')
const Category    = require('../models/Category')
const requireAuth = require('../middleware/auth')
const { cacheMiddleware, bust } = require('../utils/cache')

const CACHE_TTL = 120 // 2 minutes

// ── PUBLIC ────────────────────────────────────────────────────────────────────

// GET /api/products
router.get('/', cacheMiddleware('products', CACHE_TTL), async (req, res) => {
  try {
    const { category, featured, limit, search } = req.query
    const filter = {}

    if (category) {
      const cat = await Category.findOne({ slug: category })
      if (cat) filter.categoryId = cat._id
    }
    if (featured === 'true') filter.featured = true
    if (search) {
      const q = new RegExp(search, 'i')
      filter.$or = [{ name: q }, { material: q }, { description: q }]
    }

    const products = await Product.find(filter)
      .populate('categoryId', 'name slug')
      .sort({ sortOrder: 1, createdAt: -1 })
      .limit(limit ? parseInt(limit) : 0)

    const shaped = products.map(p => ({
      ...p.toObject(),
      categoryName: p.categoryId?.name,
      categorySlug: p.categoryId?.slug,
      coverImage:   p.images?.[0]?.url || '',
    }))

    res.json(shaped)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// GET /api/products/:slug — must come AFTER /admin routes
router.get('/:slug', cacheMiddleware('products', CACHE_TTL), async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug })
      .populate('categoryId', 'name slug')

    if (!product) return res.status(404).json({ error: 'Product not found' })

    const related = await Product.find({
      categoryId: product.categoryId._id,
      _id: { $ne: product._id },
    })
      .limit(3)
      .then(list => list.map(p => ({
        ...p.toObject(),
        categoryName: product.categoryId.name,
        categorySlug: product.categoryId.slug,
        coverImage:   p.images?.[0]?.url || '',
      })))

    res.json({
      ...product.toObject(),
      categoryName: product.categoryId.name,
      categorySlug: product.categoryId.slug,
      related,
    })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// ── ADMIN ─────────────────────────────────────────────────────────────────────

// GET /api/products/admin/all
router.get('/admin/all', requireAuth, async (req, res) => {
  try {
    const products = await Product.find()
      .populate('categoryId', 'name slug')
      .sort({ createdAt: -1 })
    res.json(products.map(p => ({
      ...p.toObject(),
      categoryName: p.categoryId?.name,
      categorySlug: p.categoryId?.slug,
      coverImage:   p.images?.[0]?.url || '',
    })))
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// GET /api/products/admin/:id
router.get('/admin/:id', requireAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('categoryId', 'name slug')
    if (!product) return res.status(404).json({ error: 'Not found' })
    res.json({ ...product.toObject(), categoryName: product.categoryId?.name })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// POST /api/products/admin
router.post('/admin', requireAuth, async (req, res) => {
  try {
    const { name, categoryId, description, price, priceOnRequest,
            material, dimensions, customOrder, featured, inStock, sortOrder, images } = req.body
    if (!name || !categoryId) return res.status(400).json({ error: 'Name and category are required' })
    const product = await Product.create({
      name, categoryId, description,
      price: priceOnRequest ? null : price,
      priceOnRequest: !!priceOnRequest,
      material, dimensions, customOrder, featured, inStock, sortOrder,
      images: images || [],
    })
    bust('products')
    bust('categories') // product count changes
    res.status(201).json(product)
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: 'A product with this name already exists' })
    res.status(500).json({ error: err.message })
  }
})

// PATCH /api/products/admin/:id
router.patch('/admin/:id', requireAuth, async (req, res) => {
  try {
    const update = { ...req.body }
    if (update.priceOnRequest) update.price = null
    const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true })
    if (!product) return res.status(404).json({ error: 'Not found' })
    bust('products')
    res.json(product)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// DELETE /api/products/admin/:id
router.delete('/admin/:id', requireAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
    if (!product) return res.status(404).json({ error: 'Not found' })

    // Delete GridFS image files stored in MongoDB
    if (product.images?.length) {
      const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' })
      for (const img of product.images) {
        if (img.fileId) {
          try { await bucket.delete(new mongoose.Types.ObjectId(img.fileId)) } catch {}
        }
      }
    }

    await Product.findByIdAndDelete(req.params.id)
    bust('products')
    bust('categories')
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
