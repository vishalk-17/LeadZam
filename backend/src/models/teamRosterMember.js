const mongoose = require('mongoose');

const teamRosterMemberSchema = new mongoose.Schema({
  organisation: { type: mongoose.Schema.Types.ObjectId, ref: 'Organisation', required: true },
  firstName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  emailId: { type: String, required: true, trim: true, lowercase: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true }
}, { timestamps: true });

teamRosterMemberSchema.index({ organisation: 1, emailId: 1 });

module.exports = mongoose.model('TeamRosterMember', teamRosterMemberSchema);
