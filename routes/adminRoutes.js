import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { requirePermission, requireMinimumRole } from '../middleware/permissions.js';
import { PERMISSIONS } from '../utils/permissions.js';
import {
  getAllUsers,
  getSystemAnalytics,
  exportTodos,
} from '../controllers/adminController.js';

const router = express.Router();

router.use(authenticate);
router.use(requireMinimumRole('admin'));

router.get('/users', requirePermission(PERMISSIONS.USER_MANAGE), getAllUsers);
router.get(
  '/analytics',
  requirePermission(PERMISSIONS.ANALYTICS_VIEW),
  getSystemAnalytics
);
router.get('/export/todos', requirePermission(PERMISSIONS.DATA_EXPORT), exportTodos);

export default router;
