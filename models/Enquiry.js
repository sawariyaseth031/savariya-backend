const mongoose = require('mongoose')

const enquirySchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName:  { type: String, default: '' },
  email:     { type: String, required: true },
  phone:     { type: String, default: '' },
  interest:  { type: String, default: '' },
  product:   { type: String, default: '' },
  message:   { type: String, default: '' },
  read:      { type: Boolean, default: false },
}, { timestamps: true })

module.exports = mongoose.model('Enquiry', enquirySchema)
