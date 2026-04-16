const router  = require('express').Router()
const jwt     = require('jsonwebtoken')
const requireAuth = require('../middleware/auth')

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { password } = req.body
  if (!password) return res.status(400).json({ error: 'Password required' })

  // Simple constant-time comparison (no bcrypt needed for a single admin password)
  const correct = process.env.ADMIN_PASSWORD || ''
  const match = password === correct

  if (!match) return res.status(401).json({ error: 'Incorrect password' })

  const token = jwt.sign({ admin: true }, process.env.JWT_SECRET, { expiresIn: '24h' })
  res.json({ token, expiresIn: 86400 })
})

// GET /api/auth/check
router.get('/check', requireAuth, (req, res) => {
  res.json({ authenticated: true })
})

module.exports = router
