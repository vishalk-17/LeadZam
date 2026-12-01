require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const connectDatabase = require('../src/config/db');
const User = require('../src/models/user');
const Organisation = require('../src/models/organisation');
const PermissionTemplate = require('../src/models/permissionTemplate');
const Lead = require('../src/models/lead');

const demoOrganisationName = 'LeadZam Demo';
const demoOwnerEmail = 'owner@leadzam.com';

async function ensureTemplate(organisationId, templateData) {
  let template = await PermissionTemplate.findOne({
    organisation: organisationId,
    name: templateData.name
  });
  if (!template) {
    template = await PermissionTemplate.create({
      organisation: organisationId,
      ...templateData
    });
  }
  return template;
}

async function ensureMember(memberData, organisationId) {
  const existingMember = await User.findOne({ emailId: memberData.emailId });
  if (existingMember) {
    if (String(existingMember.organisation) !== String(organisationId)) {
      throw new Error(`Demo account ${memberData.emailId} already belongs to another organisation`);
    }
    return existingMember;
  }

  return User.create({ ...memberData, organisation: organisationId });
}

async function seed() {
  await connectDatabase();

  try {
    let owner = await User.findOne({ emailId: demoOwnerEmail });
    let organisation = await Organisation.findOne({ name: demoOrganisationName });

    if (owner && owner.role !== 'owner') {
      throw new Error(`Demo account ${demoOwnerEmail} already exists and is not an organisation owner`);
    }
    if (owner?.organisation && (!organisation || String(owner.organisation) !== String(organisation._id))) {
      throw new Error(`Demo account ${demoOwnerEmail} already belongs to another organisation`);
    }
    if (organisation && (!owner || String(organisation.owner) !== String(owner._id))) {
      throw new Error(`Organisation "${demoOrganisationName}" already exists with a different owner`);
    }

    if (!owner) {
      owner = await User.create({
        firstName: 'Vishal',
        emailId: demoOwnerEmail,
        password: await bcrypt.hash('Password123!', 10),
        role: 'owner'
      });
    }

    if (!organisation) {
      organisation = await Organisation.create({ name: demoOrganisationName, owner: owner._id });
    }
    if (!owner.organisation) {
      owner.organisation = organisation._id;
      await owner.save();
    }

    const ownerTemplate = await ensureTemplate(organisation._id, {
      name: 'Organisation Owner',
      permissions: { viewLeads: true, createLeads: true, editLeads: true, deleteLeads: true, exportLeads: true },
      leadVisibility: 'all'
    });
    const juniorTemplate = await ensureTemplate(organisation._id, {
      name: 'Junior Caller',
      permissions: { viewLeads: true, createLeads: false, editLeads: true, deleteLeads: false, exportLeads: false },
      leadVisibility: 'assigned'
    });
    const seniorTemplate = await ensureTemplate(organisation._id, {
      name: 'Senior Caller',
      permissions: { viewLeads: true, createLeads: true, editLeads: true, deleteLeads: false, exportLeads: false },
      leadVisibility: 'all'
    });

    if (!owner.permissionTemplate) {
      owner.permissionTemplate = ownerTemplate._id;
      await owner.save();
    }

    const password = await bcrypt.hash('Password123!', 10);
    const junior = await ensureMember({
      firstName: 'Junior Caller',
      emailId: 'junior@leadzam.com',
      password,
      role: 'employee',
      permissionTemplate: juniorTemplate._id
    }, organisation._id);
    const senior = await ensureMember({
      firstName: 'Senior Caller',
      emailId: 'senior@leadzam.com',
      password,
      role: 'employee',
      permissionTemplate: seniorTemplate._id
    }, organisation._id);

    const leads = [
      { name: 'Aarav Sharma', email: 'aarav@example.com', phone: '9876543210', company: 'Nova Labs', status: 'new', assignedTo: junior._id },
      { name: 'Neha Verma', email: 'neha@example.com', phone: '9876501234', company: 'CloudKart', status: 'qualified', assignedTo: senior._id },
      { name: 'Rohan Mehta', email: 'rohan@example.com', phone: '9876512345', company: 'FinEdge', status: 'contacted', assignedTo: null }
    ];

    for (const lead of leads) {
      await Lead.updateOne(
        { organisation: organisation._id, email: lead.email },
        { $setOnInsert: { ...lead, organisation: organisation._id, createdBy: owner._id } },
        { upsert: true }
      );
    }

    console.log('Seed complete; existing application data was preserved.');
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error('Seed failed:', error.message);
  process.exitCode = 1;
});
