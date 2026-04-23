import Todo from '../models/Todo.js';
import User from '../models/User.js';

const isOwnerOrAssigned = (todo, userId) => {
  const id = String(userId);
  return (
    String(todo.createdBy || '') === id || String(todo.assignedTo || '') === id
  );
};

const buildTodoAccessFilter = (user) => {
  if (user.role === 'user') {
    return {
      $or: [{ createdBy: user._id }, { assignedTo: user._id }],
    };
  }
  return {};
};

const buildAdvancedFilter = (req) => {
  const filter = buildTodoAccessFilter(req.user);
  const { status, priority, category, assignedTo, fromDate, toDate, q } = req.query;

  if (status) {
    filter.status = status;
  }
  if (priority) {
    filter.priority = priority;
  }
  if (category) {
    filter.category = category;
  }
  if (assignedTo) {
    filter.assignedTo = assignedTo;
  }
  if (fromDate || toDate) {
    filter.createdAt = {};
    if (fromDate) {
      filter.createdAt.$gte = new Date(fromDate);
    }
    if (toDate) {
      filter.createdAt.$lte = new Date(toDate);
    }
  }
  if (q) {
    filter.$text = { $search: q };
  }

  return filter;
};

const buildSort = (sortBy = 'createdAt', sortOrder = 'desc') => ({
  [sortBy]: sortOrder === 'asc' ? 1 : -1,
  _id: -1,
});

export const createTodo = async (req, res) => {
  try {
    const payload = {
      ...req.body,
      createdBy: req.user._id,
    };

    if (req.body.assignedTo) {
      payload.assignedBy = req.user._id;
      payload.assignmentHistory = [
        {
          assignedTo: req.body.assignedTo,
          assignedBy: req.user._id,
          assignedAt: new Date(),
        },
      ];
    }

    if (payload.status === 'completed' || payload.completed === true) {
      payload.completed = true;
      payload.status = 'completed';
      payload.completedAt = new Date();
    }

    const todo = await Todo.create(payload);

    if (req.body.assignedTo) {
      await User.findByIdAndUpdate(req.body.assignedTo, {
        $push: {
          notifications: {
            message: `You have been assigned a todo: ${todo.title}`,
          },
        },
      });
    }

    res.status(201).json({
      success: true,
      data: todo,
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message,
    });
  }
};

export const getAllTodos = async (req, res) => {
  try {
    const filter = buildAdvancedFilter(req);
    const { cursor } = req.query;
    const limit = Number(req.query.limit || 10);
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder || 'desc';
    const sort = buildSort(sortBy, sortOrder);

    if (cursor) {
      filter.createdAt = {
        ...(filter.createdAt || {}),
        $lt: new Date(cursor),
      };
    }

    const todos = await Todo.find(filter).sort(sort).limit(limit + 1);
    const hasNextPage = todos.length > limit;
    const data = hasNextPage ? todos.slice(0, limit) : todos;
    const nextCursor =
      hasNextPage && data.length > 0 ? data[data.length - 1].createdAt : null;

    res.status(200).json({
      success: true,
      count: data.length,
      data,
      pagination: {
        nextCursor,
        hasNextPage,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
};

export const getTodoById = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);

    if (!todo) {
      return res.status(404).json({
        success: false,
        error: 'Todo not found',
      });
    }

    if (req.user.role === 'user' && !isOwnerOrAssigned(todo, req.user._id)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: not allowed to access this todo',
      });
    }

    res.status(200).json({
      success: true,
      data: todo,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
};

export const updateTodo = async (req, res) => {
  try {
    const existingTodo = await Todo.findById(req.params.id);

    if (!existingTodo) {
      return res.status(404).json({
        success: false,
        error: 'Todo not found',
      });
    }

    if (
      req.user.role === 'user' &&
      !isOwnerOrAssigned(existingTodo, req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: not allowed to update this todo',
      });
    }

    const updatePayload = { ...req.body };
    if (updatePayload.status === 'completed' || updatePayload.completed === true) {
      updatePayload.completed = true;
      updatePayload.status = 'completed';
      updatePayload.completedAt = new Date();
    } else if (
      updatePayload.status === 'pending' ||
      updatePayload.status === 'in-progress' ||
      updatePayload.completed === false
    ) {
      updatePayload.completed = false;
      updatePayload.completedAt = null;
    }

    const todo = await Todo.findByIdAndUpdate(req.params.id, updatePayload, {
      returnDocument: 'after',
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      data: todo,
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: err.message,
    });
  }
};

export const deleteTodo = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);

    if (!todo) {
      return res.status(404).json({
        success: false,
        error: 'Todo not found',
      });
    }

    if (req.user.role === 'user' && !isOwnerOrAssigned(todo, req.user._id)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: not allowed to delete this todo',
      });
    }

    await Todo.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      data: {},
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
};

export const toggleTodoComplete = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);

    if (!todo) {
      return res.status(404).json({
        success: false,
        error: 'Todo not found',
      });
    }

    if (req.user.role === 'user' && !isOwnerOrAssigned(todo, req.user._id)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: not allowed to toggle this todo',
      });
    }

    todo.completed = !todo.completed;
    if (todo.completed) {
      todo.status = 'completed';
      todo.completedAt = new Date();
    } else {
      todo.status = 'pending';
      todo.completedAt = null;
    }
    await todo.save();

    res.status(200).json({
      success: true,
      data: todo,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
};

export const assignTodo = async (req, res) => {
  try {
    const { assignedTo } = req.body;
    if (!assignedTo) {
      return res.status(400).json({
        success: false,
        error: 'assignedTo is required',
      });
    }

    const userToAssign = await User.findById(assignedTo);
    if (!userToAssign) {
      return res.status(404).json({
        success: false,
        error: 'User to assign not found',
      });
    }

    const todo = await Todo.findById(req.params.id);
    if (!todo) {
      return res.status(404).json({
        success: false,
        error: 'Todo not found',
      });
    }

    todo.assignedTo = assignedTo;
    todo.assignedBy = req.user._id;
    todo.assignmentHistory.push({
      assignedTo,
      assignedBy: req.user._id,
      assignedAt: new Date(),
    });
    await todo.save();

    await User.findByIdAndUpdate(assignedTo, {
      $push: {
        notifications: {
          message: `You have been assigned a todo: ${todo.title}`,
        },
      },
    });

    res.status(200).json({
      success: true,
      message: 'Todo assigned successfully',
      data: todo,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
};

export const bulkUpdateTodos = async (req, res) => {
  try {
    const { todoIds, updates } = req.body;
    if (!Array.isArray(todoIds) || todoIds.length === 0 || !updates) {
      return res.status(400).json({
        success: false,
        error: 'todoIds and updates are required',
      });
    }

    const accessFilter = buildTodoAccessFilter(req.user);
    const idsFilter = { _id: { $in: todoIds } };
    const filter = req.user.role === 'user' ? { $and: [idsFilter, accessFilter] } : idsFilter;

    const updatePayload = { ...updates };
    if (updatePayload.status === 'completed' || updatePayload.completed === true) {
      updatePayload.completed = true;
      updatePayload.status = 'completed';
      updatePayload.completedAt = new Date();
    }

    const result = await Todo.updateMany(filter, { $set: updatePayload });

    res.status(200).json({
      success: true,
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
};

export const bulkDeleteTodos = async (req, res) => {
  try {
    const { todoIds } = req.body;
    if (!Array.isArray(todoIds) || todoIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'todoIds are required',
      });
    }

    const accessFilter = buildTodoAccessFilter(req.user);
    const idsFilter = { _id: { $in: todoIds } };
    const filter = req.user.role === 'user' ? { $and: [idsFilter, accessFilter] } : idsFilter;

    const result = await Todo.deleteMany(filter);

    res.status(200).json({
      success: true,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message,
    });
  }
};
