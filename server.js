require('dotenv').config()
const express    = require('express')
const mongoose   = require('mongoose')
const cors       = require('cors')
const rateLimit  = require('express-rate-limit')

const authRoutes     = require('./routes/auth')
const categoryRoutes = require('./routes/categories')
const productRoutes  = require('./routes/products')
const enquiryRoutes  = require('./routes/enquiries')
const fileRoutes     = require('./routes/files')
const adminRoutes    = require('./routes/admin')

const app = express()

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://localhost:3000',
  'http://localhost:3001',
]
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true)
    cb(new Error(`CORS blocked: ${origin}`))
  },
  credentials: true,
}))

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// ── Rate limiting ─────────────────────────────────────────────────────────────
app.use('/api/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: { error: 'Too many requests — please try again later.' },
}))
app.use('/api/admin/', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
}))

// ── MongoDB ───────────────────────────────────────────────────────────────────
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('[WoodCraft] ✓ MongoDB connected'))
  .catch(err => { console.error('[WoodCraft] MongoDB error:', err); process.exit(1) })

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth',       authRoutes)
app.use('/api/categories', categoryRoutes)
app.use('/api/products',   productRoutes)
app.use('/api/enquiries',  enquiryRoutes)
app.use('/api/files',      fileRoutes)
app.use('/api/admin',      adminRoutes)

// Health check — used by UptimeRobot to keep Render awake
app.get('/api/health', (req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() })
})

// ── Error handler ─────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err)
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' })
})

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`[WoodCraft] ✓ Server running on port ${PORT}`))
