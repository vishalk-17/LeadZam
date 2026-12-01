const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  organisation: { type: mongoose.Schema.Types.ObjectId, ref: 'Organisation', required: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, default: '' },
  company: { type: String, default: '' },
  status: { type: String, enum: ['new', 'contacted', 'qualified', 'converted', 'lost'], default: 'new' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'user', default: null },
  assignedRoster: { type: mongoose.Schema.Types.ObjectId, ref: 'TeamRosterMember', default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true }
}, { timestamps: true });

leadSchema.index({ organisation: 1, assignedTo: 1 });
leadSchema.index({ organisation: 1, assignedRoster: 1 });

module.exports = mongoose.model('Lead', leadSchema);
