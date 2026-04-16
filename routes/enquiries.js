const router      = require('express').Router()
const Enquiry     = require('../models/Enquiry')
const requireAuth = require('../middleware/auth')

// POST /api/enquiries  (public — website contact form)
router.post('/', async (req, res) => {
  try {
    const { firstName, lastName, email, phone, interest, product, message } = req.body
    if (!firstName || !email) return res.status(400).json({ error: 'Name and email are required' })
    const enquiry = await Enquiry.create({ firstName, lastName, email, phone, interest, product, message })
    res.status(201).json({ success: true, id: enquiry._id })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// GET /api/enquiries/admin  (admin only)
router.get('/admin', requireAuth, async (req, res) => {
  try {
    const enquiries = await Enquiry.find().sort({ createdAt: -1 })
    res.json(enquiries)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// PATCH /api/enquiries/admin/:id  (mark read/unread)
router.patch('/admin/:id', requireAuth, async (req, res) => {
  try {
    const enq = await Enquiry.findByIdAndUpdate(req.params.id, { read: req.body.read }, { new: true })
    if (!enq) return res.status(404).json({ error: 'Not found' })
    res.json(enq)
  } catch (err) { res.status(500).json({ error: err.message }) }
})

// DELETE /api/enquiries/admin/:id
router.delete('/admin/:id', requireAuth, async (req, res) => {
  try {
    await Enquiry.findByIdAndDelete(req.params.id)
    res.json({ ok: true })
  } catch (err) { res.status(500).json({ error: err.message }) }
})

module.exports = router
