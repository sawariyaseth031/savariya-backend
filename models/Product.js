const mongoose = require('mongoose')
const slugify  = require('../utils/slugify')

const imageSchema = new mongoose.Schema({
  url:       { type: String, required: true },
  altText:   { type: String, default: '' },
  fileId:    { type: mongoose.Schema.Types.ObjectId, default: null },
  sortOrder: { type: Number, default: 0 },
}, { _id: false })

const productSchema = new mongoose.Schema({
  categoryId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  name:           { type: String, required: true, trim: true },
  slug:           { type: String, unique: true },
  description:    { type: String, default: '' },
  price:          { type: Number, default: null },
  priceOnRequest: { type: Boolean, default: false },
  material:       { type: String, default: '' },
  dimensions: {
    width:  { type: Number, default: null },
    height: { type: Number, default: null },
    depth:  { type: Number, default: null },
  },
  customOrder: { type: Boolean, default: false },
  featured:    { type: Boolean, default: false },
  inStock:     { type: Boolean, default: true },
  sortOrder:   { type: Number, default: 0 },
  images:      [imageSchema],
}, { timestamps: true })

productSchema.pre('save', function (next) {
  if (this.isModified('name') || !this.slug) {
    this.slug = slugify(this.name)
  }
  next()
})

productSchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate()
  if (update.name) update.slug = slugify(update.name)
  next()
})

module.exports = mongoose.model('Product', productSchema)
