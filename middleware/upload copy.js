const multer = require('multer')
const { GridFsStorage } = require('multer-gridfs-storage')

const storage = new GridFsStorage({
  url: process.env.MONGODB_URI,
  options: { useNewUrlParser: true },
  file: (req, file) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif']
    if (!allowed.includes(file.mimetype)) {
      return Promise.reject(new Error('Only JPG, PNG, WebP, AVIF images are allowed'))
    }
    return {
      bucketName: 'uploads',
      filename: `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`,
    }
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8 MB
})

module.exports = upload
