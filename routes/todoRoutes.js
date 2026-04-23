import express from 'express';
import {
  getTodoById,
  getAllTodos,
  createTodo,
  updateTodo,
  deleteTodo,
  toggleTodoComplete,
  assignTodo,
  bulkUpdateTodos,
  bulkDeleteTodos,
} from '../controllers/todoController.js';
import { authenticate } from '../middleware/auth.js';
import { requirePermission } from '../middleware/permissions.js';
import { PERMISSIONS } from '../utils/permissions.js';

const router = express.Router();

router.use(authenticate);

router
  .route('/')
  .get(requirePermission(PERMISSIONS.TODO_READ), getAllTodos)
  .post(requirePermission(PERMISSIONS.TODO_CREATE), createTodo);

router
  .route('/:id')
  .get(requirePermission(PERMISSIONS.TODO_READ), getTodoById)
  .put(requirePermission(PERMISSIONS.TODO_UPDATE), updateTodo)
  .delete(requirePermission(PERMISSIONS.TODO_DELETE), deleteTodo);

router
  .route('/:id/toggle')
  .patch(requirePermission(PERMISSIONS.TODO_UPDATE), toggleTodoComplete);

router
  .route('/:id/assign')
  .patch(requirePermission(PERMISSIONS.TODO_ASSIGN), assignTodo);

router
  .route('/bulk/update')
  .patch(requirePermission(PERMISSIONS.TODO_BULK), bulkUpdateTodos);

router
  .route('/bulk/delete')
  .delete(requirePermission(PERMISSIONS.TODO_BULK), bulkDeleteTodos);

export default router;
