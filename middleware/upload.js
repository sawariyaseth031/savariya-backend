/**
 * Custom GridFS multer storage engine.
 *
 * Replaces multer-gridfs-storage which is broken with Mongoose 8 / MongoDB
 * driver 6+. This writes directly to GridFSBucket using the modern API.
 */
const multer  = require('multer')
const mongoose = require('mongoose')
const { Readable } = require('stream')
const crypto  = require('crypto')
const path    = require('path')

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']

// Custom storage engine
const gridFsStorage = {
  _handleFile(req, file, cb) {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WebP, AVIF images are allowed'))
    }

    const db = mongoose.connection.db
    if (!db) return cb(new Error('Database not connected'))

    const bucket = new mongoose.mongo.GridFSBucket(db, { bucketName: 'uploads' })
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname || '.jpg')}`

    const uploadStream = bucket.openUploadStream(filename, {
      contentType: file.mimetype,
    })

    file.stream.pipe(uploadStream)

    uploadStream.on('error', cb)

    uploadStream.on('finish', () => {
      cb(null, {
        id:          uploadStream.id,
        filename:    uploadStream.filename,
        contentType: file.mimetype,
        size:        uploadStream.length,
      })
    })
  },

  _removeFile(req, file, cb) {
    if (!file.id) return cb(null)
    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'uploads' })
    bucket.delete(file.id, cb)
  },
}

const upload = multer({
  storage: gridFsStorage,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB
  fileFilter(req, file, cb) {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new Error('Only JPG, PNG, WebP, AVIF images are allowed'))
    }
    cb(null, true)
  },
})

module.exports = upload