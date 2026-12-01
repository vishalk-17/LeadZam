require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../src/models/user');
const Organisation = require('../src/models/organisation');
const PermissionTemplate = require('../src/models/permissionTemplate');
const Lead = require('../src/models/lead');

async function seed() {
  await mongoose.connect(process.env.DB_CONNECT_STRING);
  await Promise.all([User.deleteMany({}), Organisation.deleteMany({}), PermissionTemplate.deleteMany({}), Lead.deleteMany({})]);

  const organisation = await Organisation.create({ name: 'LeadZam Demo', owner: null });
  const owner = await User.create({ firstName: 'Vishal', emailId: 'owner@leadzam.com', password: await bcrypt.hash('Password123!', 10), role: 'owner', organisation: organisation._id });
  organisation.owner = owner._id;
  await organisation.save();

  const ownerTemplate = await PermissionTemplate.create({
    organisation: organisation._id,
    name: 'Organisation Owner',
    permissions: { viewLeads: true, createLeads: true, editLeads: true, deleteLeads: true, exportLeads: true },
    leadVisibility: 'all'
  });
  const juniorTemplate = await PermissionTemplate.create({
    organisation: organisation._id,
    name: 'Junior Caller',
    permissions: { viewLeads: true, createLeads: false, editLeads: true, deleteLeads: false, exportLeads: false },
    leadVisibility: 'assigned'
  });
  const seniorTemplate = await PermissionTemplate.create({
    organisation: organisation._id,
    name: 'Senior Caller',
    permissions: { viewLeads: true, createLeads: true, editLeads: true, deleteLeads: false, exportLeads: false },
    leadVisibility: 'all'
  });

  owner.permissionTemplate = ownerTemplate._id;
  await owner.save();

  const junior = await User.create({ firstName: 'Junior Caller', emailId: 'junior@leadzam.com', password: await bcrypt.hash('Password123!', 10), role: 'employee', organisation: organisation._id, permissionTemplate: juniorTemplate._id });
  const senior = await User.create({ firstName: 'Senior Caller', emailId: 'senior@leadzam.com', password: await bcrypt.hash('Password123!', 10), role: 'employee', organisation: organisation._id, permissionTemplate: seniorTemplate._id });

  await Lead.insertMany([
    { organisation: organisation._id, name: 'Aarav Sharma', email: 'aarav@example.com', phone: '9876543210', company: 'Nova Labs', status: 'new', assignedTo: junior._id, createdBy: owner._id },
    { organisation: organisation._id, name: 'Neha Verma', email: 'neha@example.com', phone: '9876501234', company: 'CloudKart', status: 'qualified', assignedTo: senior._id, createdBy: owner._id },
    { organisation: organisation._id, name: 'Rohan Mehta', email: 'rohan@example.com', phone: '9876512345', company: 'FinEdge', status: 'contacted', assignedTo: null, createdBy: owner._id }
  ]);

  console.log('Seed complete');
  await mongoose.disconnect();
}

seed().catch((error) => { console.error(error); process.exit(1); });
