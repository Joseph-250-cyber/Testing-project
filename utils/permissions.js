export const PERMISSIONS = {
  TODO_CREATE: 'todo:create',
  TODO_READ: 'todo:read',
  TODO_UPDATE: 'todo:update',
  TODO_DELETE: 'todo:delete',
  TODO_ASSIGN: 'todo:assign',
  TODO_BULK: 'todo:bulk',
  USER_MANAGE: 'user:manage',
  ANALYTICS_VIEW: 'analytics:view',
  DATA_EXPORT: 'data:export',
};

export const rolePermissions = {
  user: [
    PERMISSIONS.TODO_CREATE,
    PERMISSIONS.TODO_READ,
    PERMISSIONS.TODO_UPDATE,
    PERMISSIONS.TODO_DELETE,
    PERMISSIONS.TODO_BULK,
  ],
  manager: [
    PERMISSIONS.TODO_CREATE,
    PERMISSIONS.TODO_READ,
    PERMISSIONS.TODO_UPDATE,
    PERMISSIONS.TODO_DELETE,
    PERMISSIONS.TODO_ASSIGN,
    PERMISSIONS.TODO_BULK,
    PERMISSIONS.ANALYTICS_VIEW,
  ],
  admin: Object.values(PERMISSIONS),
};

export const roleHierarchy = {
  user: 1,
  manager: 2,
  admin: 3,
};
