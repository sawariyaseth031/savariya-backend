const router      = require('express').Router()
const mongoose    = require('mongoose')
const upload      = require('../middleware/upload')
const requireAuth = require('../middleware/auth')

// POST /api/files/upload  (admin only)
router.post('/upload', requireAuth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' })

  const baseUrl = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`
  console.log('req.file ', req.file);
  const url = `${baseUrl}/api/files/${req.file.id}`

  res.json({ url, fileId: req.file.id, filename: req.file.filename })
})

// GET /api/files/:fileId  (public — serves the image bytes)
router.get('/:fileId', async (req, res) => {
  try {
    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' })
    const id = new mongoose.Types.ObjectId(req.params.fileId)

    const files = await mongoose.connection.db
      .collection('uploads.files')
      .find({ _id: id })
      .toArray()

    if (!files.length) return res.status(404).json({ error: 'File not found' })

    res.set('Content-Type', files[0].contentType || 'image/jpeg')
    res.set('Cache-Control', 'public, max-age=31536000') // 1-year browser cache

    const stream = bucket.openDownloadStream(id)
    stream.on('error', () => res.status(404).json({ error: 'File not found' }))
    stream.pipe(res)
  } catch {
    res.status(400).json({ error: 'Invalid file ID' })
  }
})

// DELETE /api/files/:fileId  (admin only)
router.delete('/:fileId', requireAuth, async (req, res) => {
  try {
    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' })
    await bucket.delete(new mongoose.Types.ObjectId(req.params.fileId))
    res.json({ ok: true })
  } catch {
    res.status(400).json({ error: 'Could not delete file' })
  }
})

module.exports = router
