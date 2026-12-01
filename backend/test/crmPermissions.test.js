const test = require('node:test');
const assert = require('node:assert/strict');
const { hasCrmPermission } = require('../src/utils/crmPermissions');

test('user role can view leads when the assigned template allows it', () => {
  assert.equal(hasCrmPermission('user', { viewLeads: true }, 'viewLeads'), true);
});

test('user role cannot mutate or export leads even with a permissive template', () => {
  const permissions = {
    viewLeads: true,
    createLeads: true,
    editLeads: true,
    deleteLeads: true,
    exportLeads: true
  };

  for (const permission of ['createLeads', 'editLeads', 'deleteLeads', 'exportLeads']) {
    assert.equal(hasCrmPermission('user', permissions, permission), false);
  }
});

test('employee permissions continue to follow their assigned template', () => {
  assert.equal(hasCrmPermission('employee', { viewLeads: true, editLeads: false }, 'viewLeads'), true);
  assert.equal(hasCrmPermission('employee', { viewLeads: true, editLeads: false }, 'editLeads'), false);
});
