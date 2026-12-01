const mongoose = require('mongoose');

const permissionTemplateSchema = new mongoose.Schema({
  organisation: { type: mongoose.Schema.Types.ObjectId, ref: 'Organisation', required: true },
  name: { type: String, required: true, trim: true },
  permissions: {
    viewLeads: { type: Boolean, default: true },
    createLeads: { type: Boolean, default: false },
    editLeads: { type: Boolean, default: false },
    deleteLeads: { type: Boolean, default: false },
    exportLeads: { type: Boolean, default: false }
  },
  leadVisibility: { type: String, enum: ['assigned', 'all'], default: 'assigned' }
}, { timestamps: true });

module.exports = mongoose.model('PermissionTemplate', permissionTemplateSchema);
