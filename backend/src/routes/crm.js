const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const Organisation = require('../models/organisation');
const PermissionTemplate = require('../models/permissionTemplate');
const Lead = require('../models/lead');
const TeamRosterMember = require('../models/teamRosterMember');
const userMiddleware = require('../middleware/userMiddleware');
const { hasCrmPermission } = require('../utils/crmPermissions');

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const permissionKeys = ['viewLeads', 'createLeads', 'editLeads', 'deleteLeads', 'exportLeads'];
const leadStatuses = ['new', 'contacted', 'qualified', 'converted', 'lost'];

const isValidPermissionPatch = (permissions) => permissions && typeof permissions === 'object' &&
  Object.entries(permissions).every(([key, value]) => permissionKeys.includes(key) && typeof value === 'boolean');

const serialiseUser = (user) => ({
  _id: user._id,
  firstName: user.firstName,
  emailId: user.emailId,
  role: user.role,
  organisation: user.organisation,
  permissionTemplate: user.permissionTemplate
});

const serialiseTemplateForRole = (template, role) => {
  if (!template) return null;
  const serialised = template.toObject();
  if (role === 'user') {
    serialised.permissions = {
      ...serialised.permissions,
      createLeads: false,
      editLeads: false,
      deleteLeads: false,
      exportLeads: false
    };
  }
  return serialised;
};

const resolveLeadAssignee = async (value, organisation) => {
  if (value === undefined || value === null || value === '') {
    return { assignedTo: null, assignedRoster: null };
  }
  if (typeof value !== 'string') return null;

  if (value.startsWith('roster:')) {
    const rosterId = value.slice('roster:'.length);
    if (!rosterId) return null;
    const member = await TeamRosterMember.findOne({ _id: rosterId, organisation });
    return member ? { assignedTo: null, assignedRoster: member._id } : null;
  }

  const accountId = value.startsWith('account:') ? value.slice('account:'.length) : value;
  if (!accountId) return null;
  const member = await User.findOne({ _id: accountId, organisation });
  return member ? { assignedTo: member._id, assignedRoster: null } : null;
};

const ownerOnly = (req, res, next) => {
  if (!['owner', 'admin'].includes(req.result.role)) {
    return res.status(403).json({ message: 'Owner permission required' });
  }
  next();
};

const loadTemplate = async (req, res, next) => {
  if (!req.result.permissionTemplate) return res.status(403).json({ message: 'No permission template assigned' });
  const template = await PermissionTemplate.findOne({
    _id: req.result.permissionTemplate,
    organisation: req.result.organisation
  });
  if (!template) return res.status(403).json({ message: 'Permission template not found' });
  req.permissions = template.permissions;
  req.leadVisibility = template.leadVisibility;
  next();
};

const requirePermission = (permission) => (req, res, next) => {
  if (hasCrmPermission(req.result.role, req.permissions, permission)) return next();
  return res.status(403).json({ message: `Permission denied: ${permission}` });
};

router.post('/bootstrap', async (req, res) => {
  let owner;
  let organisation;
  let template;
  let normalisedEmail;

  try {
    const { organisationName, firstName, emailId, password } = req.body || {};
    if (![organisationName, firstName, emailId, password].every((value) => typeof value === 'string' && value.trim())) {
      return res.status(400).json({ message: 'Organisation, name, email and password are required' });
    }
    const normalisedOrganisationName = organisationName.trim();
    const normalisedFirstName = firstName.trim();
    normalisedEmail = emailId.trim().toLowerCase();
    if (normalisedFirstName.length < 2 || normalisedFirstName.length > 100) {
      return res.status(400).json({ message: 'Name must be between 2 and 100 characters' });
    }
    if (!emailPattern.test(normalisedEmail) || password.length < 8) {
      return res.status(400).json({ message: 'Enter a valid email and a password of at least 8 characters' });
    }
    if (!process.env.JWT_KEY) return res.status(503).json({ message: 'Authentication is not configured' });
    if (await User.findOne({ emailId: normalisedEmail })) {
      return res.status(409).json({ message: 'Email already exists' });
    }
    owner = await User.create({
      firstName: normalisedFirstName,
      emailId: normalisedEmail,
      password: await bcrypt.hash(password, 10),
      role: 'owner'
    });
    organisation = await Organisation.create({ name: normalisedOrganisationName, owner: owner._id });
    template = await PermissionTemplate.create({
      organisation: organisation._id,
      name: 'Organisation Owner',
      permissions: { viewLeads: true, createLeads: true, editLeads: true, deleteLeads: true, exportLeads: true },
      leadVisibility: 'all'
    });
    owner.organisation = organisation._id;
    owner.permissionTemplate = template._id;
    await owner.save();
    const token = jwt.sign({ _id: owner._id }, process.env.JWT_KEY, { expiresIn: '8h' });
    res.cookie('token', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 8 * 60 * 60 * 1000 });
    res.status(201).json({ user: serialiseUser(owner), organisation });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'Email already exists' });
    try {
      if (template) await PermissionTemplate.deleteOne({ _id: template._id, organisation: organisation?._id });
      if (organisation) await Organisation.deleteOne({ _id: organisation._id, owner: owner?._id });
      if (owner) await User.deleteOne({ _id: owner._id, emailId: normalisedEmail });
    } catch (cleanupError) {
      console.error('Organisation bootstrap cleanup failed:', cleanupError);
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Some organisation details are invalid. Check the name, email and password.' });
    }
    console.error('Organisation bootstrap failed:', error);
    return res.status(500).json({ message: 'Could not create organisation account. Please try again.' });
  }
});

router.use(userMiddleware);

router.get('/me', async (req, res) => {
  const user = await User.findById(req.result._id).populate('permissionTemplate organisation');
  res.json({
    user: serialiseUser(user),
    organisation: user.organisation,
    template: serialiseTemplateForRole(user.permissionTemplate, user.role)
  });
});

router.get('/members', ownerOnly, async (req, res) => {
  const [users, rosterMembers] = await Promise.all([
    User.find({ organisation: req.result.organisation }).populate('permissionTemplate'),
    TeamRosterMember.find({ organisation: req.result.organisation }).sort({ createdAt: -1 })
  ]);
  res.json([
    ...users.map((user) => ({ ...serialiseUser(user), memberType: 'account' })),
    ...rosterMembers.map((member) => ({
      _id: member._id,
      firstName: member.firstName,
      emailId: member.emailId,
      role: 'roster',
      organisation: member.organisation,
      permissionTemplate: null,
      memberType: 'roster'
    }))
  ]);
});

router.post('/roster', ownerOnly, async (req, res) => {
  const { firstName, emailId } = req.body || {};
  if (typeof firstName !== 'string' || firstName.trim().length < 2 ||
      typeof emailId !== 'string' || !emailPattern.test(emailId.trim())) {
    return res.status(400).json({ message: 'Enter a name and valid email address' });
  }
  const member = await TeamRosterMember.create({
    organisation: req.result.organisation,
    firstName: firstName.trim(),
    emailId: emailId.trim().toLowerCase(),
    createdBy: req.result._id
  });
  res.status(201).json({
    _id: member._id,
    firstName: member.firstName,
    emailId: member.emailId,
    role: 'roster',
    organisation: member.organisation,
    permissionTemplate: null,
    memberType: 'roster'
  });
});

router.delete('/roster/:id', ownerOnly, async (req, res) => {
  const member = await TeamRosterMember.findOne({
    _id: req.params.id,
    organisation: req.result.organisation
  });
  if (!member) return res.status(404).json({ message: 'Roster employee not found' });

  await Lead.updateMany(
    { organisation: req.result.organisation, assignedRoster: member._id },
    { $set: { assignedRoster: null } }
  );
  await member.deleteOne();
  res.json({ message: 'Roster employee removed; assigned leads are now unassigned' });
});

router.delete('/members/:id', ownerOnly, async (req, res) => {
  const member = await User.findOne({
    _id: req.params.id,
    organisation: req.result.organisation,
    role: { $in: ['employee', 'user'] }
  });
  if (!member) return res.status(404).json({ message: 'Team member not found' });

  await Lead.updateMany(
    { organisation: req.result.organisation, assignedTo: member._id },
    { $set: { assignedTo: null } }
  );
  const deletedMember = await User.findOneAndDelete({
    _id: member._id,
    organisation: req.result.organisation,
    role: { $in: ['employee', 'user'] }
  });
  if (!deletedMember) return res.status(404).json({ message: 'Team member not found' });

  res.json({ message: 'Team member account deleted; assigned leads are now unassigned' });
});

router.post('/members', ownerOnly, async (req, res) => {
  const { firstName, emailId, password, templateId } = req.body;
  const memberRole = req.body.role || 'employee';
  if (typeof firstName !== 'string' || firstName.trim().length < 2 ||
      typeof emailId !== 'string' || !emailPattern.test(emailId.trim()) ||
      !['employee', 'user'].includes(memberRole)) {
    return res.status(400).json({ message: 'Enter a name, valid email address and supported member role' });
  }
  const template = await PermissionTemplate.findOne({ _id: templateId, organisation: req.result.organisation });
  if (!template) return res.status(400).json({ message: 'Valid permission template required' });
  if (memberRole === 'user' && !template.permissions.viewLeads) {
    return res.status(400).json({ message: 'A read-only user needs a template with lead viewing enabled' });
  }
  const normalisedEmail = emailId.trim().toLowerCase();
  const existingUser = await User.findOne({ emailId: normalisedEmail });
  let member;

  if (existingUser) {
    if (existingUser.organisation || existingUser.role !== 'user') {
      return res.status(409).json({ message: 'This email already belongs to an account attached to an organisation' });
    }

    member = await User.findOneAndUpdate(
      { _id: existingUser._id, organisation: null, role: 'user' },
      { $set: { role: memberRole, organisation: req.result.organisation, permissionTemplate: template._id } },
      { new: true, runValidators: true }
    );
    if (!member) {
      return res.status(409).json({ message: 'This account has already been added to an organisation' });
    }
  } else {
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ message: 'A password of at least 8 characters is required for a new account' });
    }
    try {
      member = await User.create({
        firstName: firstName.trim(),
        emailId: normalisedEmail,
        password: await bcrypt.hash(password, 10),
        role: memberRole,
        organisation: req.result.organisation,
        permissionTemplate: template._id
      });
    } catch (error) {
      const emailConflict = error.code === 11000 &&
        (error.keyPattern?.emailId || error.keyValue?.emailId);
      if (emailConflict) {
        const concurrentUser = await User.findOne({ emailId: normalisedEmail });
        if (!concurrentUser) throw error;

        if (!concurrentUser.organisation && concurrentUser.role === 'user') {
          member = await User.findOneAndUpdate(
            { _id: concurrentUser._id, organisation: null, role: 'user' },
            { $set: { role: memberRole, organisation: req.result.organisation, permissionTemplate: template._id } },
            { new: true, runValidators: true }
          );
          if (member) return res.status(201).json(serialiseUser(member));
        } else if (String(concurrentUser.organisation) === String(req.result.organisation) &&
                   concurrentUser.role === memberRole) {
          return res.status(200).json(serialiseUser(concurrentUser));
        } else {
          return res.status(409).json({ message: 'This email already belongs to an account attached to an organisation' });
        }

        const linkedUser = await User.findById(concurrentUser._id);
        if (linkedUser && String(linkedUser.organisation) === String(req.result.organisation) &&
            linkedUser.role === memberRole) {
          return res.status(200).json(serialiseUser(linkedUser));
        }
        return res.status(409).json({ message: 'This account has already been added to an organisation' });
      }
      throw error;
    }
  }

  res.status(201).json(serialiseUser(member));
});

router.get('/templates', ownerOnly, async (req, res) => {
  res.json(await PermissionTemplate.find({ organisation: req.result.organisation }).sort({ createdAt: -1 }));
});

router.post('/templates', ownerOnly, async (req, res) => {
  if (typeof req.body.name !== 'string' || !req.body.name.trim() ||
      (req.body.permissions !== undefined && !isValidPermissionPatch(req.body.permissions)) ||
      (req.body.leadVisibility !== undefined && !['assigned', 'all'].includes(req.body.leadVisibility))) {
    return res.status(400).json({ message: 'Provide a template name, valid permissions and visibility' });
  }
  const template = await PermissionTemplate.create({
    organisation: req.result.organisation,
    name: req.body.name.trim(),
    permissions: req.body.permissions,
    leadVisibility: req.body.leadVisibility
  });
  res.status(201).json(template);
});

router.patch('/templates/:id', ownerOnly, async (req, res) => {
  if ((req.body.name !== undefined && (typeof req.body.name !== 'string' || !req.body.name.trim())) ||
      (req.body.permissions !== undefined && !isValidPermissionPatch(req.body.permissions)) ||
      (req.body.leadVisibility !== undefined && !['assigned', 'all'].includes(req.body.leadVisibility))) {
    return res.status(400).json({ message: 'Invalid template update' });
  }
  const template = await PermissionTemplate.findOne({ _id: req.params.id, organisation: req.result.organisation });
  if (!template) return res.status(404).json({ message: 'Template not found' });
  if (req.body.name !== undefined) template.name = req.body.name.trim();
  if (req.body.permissions) template.permissions = { ...template.permissions, ...req.body.permissions };
  if (req.body.leadVisibility) template.leadVisibility = req.body.leadVisibility;
  await template.save();
  res.json(template);
});

router.patch('/members/:id/template', ownerOnly, async (req, res) => {
  const member = await User.findOne({ _id: req.params.id, organisation: req.result.organisation });
  const template = await PermissionTemplate.findOne({ _id: req.body.templateId, organisation: req.result.organisation });
  if (!member || !template) return res.status(404).json({ message: 'Member or template not found' });
  if (member.role === 'user' && !template.permissions.viewLeads) {
    return res.status(400).json({ message: 'A read-only user needs a template with lead viewing enabled' });
  }
  member.permissionTemplate = template._id;
  await member.save();
  res.json(serialiseUser(member));
});

router.get('/stats', loadTemplate, requirePermission('viewLeads'), async (req, res) => {
  const query = { organisation: req.result.organisation };
  if (req.leadVisibility === 'assigned') query.assignedTo = req.result._id;
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const emptyStats = { total: 0, new: 0, contacted: 0, qualified: 0, converted: 0, lost: 0, thisMonth: 0 };
  const [stats = emptyStats] = await Lead.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        new: { $sum: { $cond: [{ $eq: ['$status', 'new'] }, 1, 0] } },
        contacted: { $sum: { $cond: [{ $eq: ['$status', 'contacted'] }, 1, 0] } },
        qualified: { $sum: { $cond: [{ $eq: ['$status', 'qualified'] }, 1, 0] } },
        converted: { $sum: { $cond: [{ $eq: ['$status', 'converted'] }, 1, 0] } },
        lost: { $sum: { $cond: [{ $eq: ['$status', 'lost'] }, 1, 0] } },
        thisMonth: { $sum: { $cond: [{ $gte: ['$createdAt', monthStart] }, 1, 0] } }
      }
    },
    { $project: { _id: 0, total: 1, new: 1, contacted: 1, qualified: 1, converted: 1, lost: 1, thisMonth: 1 } }
  ]);
  res.json(stats);
});

router.get('/leads', loadTemplate, requirePermission('viewLeads'), async (req, res) => {
  const query = { organisation: req.result.organisation };
  if (req.leadVisibility === 'assigned') query.assignedTo = req.result._id;
  if (req.query.search) {
    const search = new RegExp(escapeRegex(String(req.query.search).slice(0, 100)), 'i');
    query.$or = [{ name: search }, { email: search }, { company: search }, { phone: search }];
  }
  if (req.query.status) {
    if (!leadStatuses.includes(String(req.query.status))) {
      return res.status(400).json({ message: 'Invalid lead status filter' });
    }
    query.status = String(req.query.status);
  }
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
  const [leads, total] = await Promise.all([
    Lead.find(query)
      .populate('assignedTo', 'firstName emailId')
      .populate('assignedRoster', 'firstName emailId')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Lead.countDocuments(query)
  ]);
  res.json({ leads, page, limit, total });
});

router.post('/leads', loadTemplate, requirePermission('createLeads'), async (req, res) => {
  const { name, email } = req.body;
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !emailPattern.test(email.trim())) {
    return res.status(400).json({ message: 'A lead name and valid email are required' });
  }
  const assignee = await resolveLeadAssignee(req.body.assignedTo, req.result.organisation);
  if (!assignee) return res.status(400).json({ message: 'Assignee must belong to this organisation' });
  const lead = await Lead.create({
    organisation: req.result.organisation,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: req.body.phone,
    company: req.body.company,
    status: req.body.status,
    ...assignee,
    createdBy: req.result._id
  });
  res.status(201).json(lead);
});

router.patch('/leads/:id', loadTemplate, requirePermission('editLeads'), async (req, res) => {
  const lead = await Lead.findOne({ _id: req.params.id, organisation: req.result.organisation });
  if (!lead) return res.status(404).json({ message: 'Lead not found' });
  if (req.leadVisibility === 'assigned' && String(lead.assignedTo) !== String(req.result._id)) {
    return res.status(403).json({ message: 'Lead is not assigned to you' });
  }
  let assignee;
  if (req.body.assignedTo !== undefined) {
    assignee = await resolveLeadAssignee(req.body.assignedTo, req.result.organisation);
    if (!assignee) return res.status(400).json({ message: 'Invalid assignee' });
  }
  if (req.body.name !== undefined && (typeof req.body.name !== 'string' || !req.body.name.trim())) {
    return res.status(400).json({ message: 'Lead name cannot be empty' });
  }
  if (req.body.email !== undefined && (typeof req.body.email !== 'string' || !emailPattern.test(req.body.email.trim()))) {
    return res.status(400).json({ message: 'Enter a valid email' });
  }
  if (req.body.status !== undefined && !leadStatuses.includes(req.body.status)) {
    return res.status(400).json({ message: 'Invalid lead status' });
  }
  ['name', 'email', 'phone', 'company', 'status'].forEach((key) => {
    if (req.body[key] !== undefined) lead[key] = key === 'name' || key === 'email' ? req.body[key].trim() : req.body[key];
  });
  if (assignee) {
    lead.assignedTo = assignee.assignedTo;
    lead.assignedRoster = assignee.assignedRoster;
  }
  await lead.save();
  res.json(lead);
});

router.delete('/leads/:id', loadTemplate, requirePermission('deleteLeads'), async (req, res) => {
  const query = { _id: req.params.id, organisation: req.result.organisation };
  if (req.leadVisibility === 'assigned') query.assignedTo = req.result._id;
  const lead = await Lead.findOne(query);
  if (!lead) return res.status(404).json({ message: 'Lead not found' });
  await lead.deleteOne();
  res.json({ message: 'Lead deleted' });
});

router.get('/leads/export/csv', loadTemplate, requirePermission('exportLeads'), async (req, res) => {
  const query = { organisation: req.result.organisation };
  if (req.leadVisibility === 'assigned') query.assignedTo = req.result._id;
  const leads = await Lead.find(query)
    .populate('assignedTo', 'firstName emailId')
    .populate('assignedRoster', 'firstName emailId');
  const csvEscape = (value) => {
    const safeValue = String(value ?? '').replace(/^[\s\u0000-\u001f]*([=+\-@])/, "'$1");
    return `"${safeValue.replace(/"/g, '""')}"`;
  };
  const rows = [
    ['Name', 'Email', 'Phone', 'Company', 'Status', 'Assigned To'].join(','),
    ...leads.map((lead) => [
      lead.name,
      lead.email,
      lead.phone,
      lead.company,
      lead.status,
      lead.assignedTo?.emailId || lead.assignedRoster?.emailId || ''
    ].map(csvEscape).join(','))
  ];
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="leads.csv"');
  res.send(rows.join('\n'));
});

module.exports = router;
