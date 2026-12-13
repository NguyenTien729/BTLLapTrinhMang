const mongoose = require('mongoose');
module.exports = mongoose.model('Upload', new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  url: { type: String, required: true, unique: true },
  filename: { type: String, required: true },
  originalName: String,
  mimeType: String,
  size: Number,
  type: { type: String, enum: ['image', 'video', 'file'], required: true },
}, { timestamps: true }));
