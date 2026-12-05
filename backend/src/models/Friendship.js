const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  pair: { type: String, required: true, unique: true },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'accepted'], default: 'pending', required: true },
  acceptedAt: { type: Date, default: null },
}, { timestamps: true });
schema.index({ members: 1, status: 1 });
schema.statics.pairKey = (a, b) => [String(a).toLowerCase(), String(b).toLowerCase()].sort().join(':');
module.exports = mongoose.model('Friendship', schema);
