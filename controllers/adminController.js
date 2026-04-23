import User from '../models/User.js';
import Todo from '../models/Todo.js';

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password -refreshToken');
    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getSystemAnalytics = async (req, res) => {
  try {
    const [usersCount, todosCount, completedTodos] = await Promise.all([
      User.countDocuments(),
      Todo.countDocuments(),
      Todo.countDocuments({ completed: true }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        usersCount,
        todosCount,
        completedTodos,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const exportTodos = async (req, res) => {
  try {
    const todos = await Todo.find();
    res.status(200).json({
      success: true,
      exportedAt: new Date().toISOString(),
      count: todos.length,
      data: todos,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
