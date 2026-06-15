export const roleRights = new Map<string, string[]>([
  ['user', ['common', 'user']],
  ['admin', ['common', 'admin']],
  ['supporting_admin', ['common', 'supporting_admin']],
  ['super_admin', ['common', 'admin', 'supporting_admin', 'super_admin']],
]);

export const Roles = ['admin', 'supporting_admin', 'super_admin', 'user'];
