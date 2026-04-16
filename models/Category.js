const mongoose = require('mongoose')
const slugify  = require('../utils/slugify')

const categorySchema = new mongoose.Schema({
  name:        { type: String, required: true, trim: true },
  slug:        { type: String, unique: true },
  description: { type: String, default: '' },
  coverImage:  { type: String, default: '' },
  sortOrder:   { type: Number, default: 0 },
  featured:    { type: Boolean, default: false },
}, { timestamps: true })

categorySchema.pre('save', function (next) {
  if (this.isModified('name') || !this.slug) {
    this.slug = slugify(this.name)
  }
  next()
})

categorySchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate()
  if (update.name) update.slug = slugify(update.name)
  next()
})

module.exports = mongoose.model('Category', categorySchema)
