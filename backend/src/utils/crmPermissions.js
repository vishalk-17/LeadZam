const hasCrmPermission = (role, permissions, permission) => {
  if (role === 'user') {
    return permission === 'viewLeads' && Boolean(permissions?.viewLeads);
  }
  return Boolean(permissions?.[permission]);
};

module.exports = { hasCrmPermission };
