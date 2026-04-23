import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../app.js';
import User from '../../models/User.js';
import Todo from '../../models/Todo.js';

let mongoServer;

const registerAndLogin = async (name, email, password = 'Password1!') => {
  await request(app).post('/api/auth/register').send({ name, email, password });
  const loginRes = await request(app).post('/api/auth/login').send({
    email,
    password,
  });
  const user = await User.findOne({ email });
  return { token: loginRes.body.accessToken, user };
};

beforeAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 30000);

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
}, 30000);

beforeEach(async () => {
  await Todo.deleteMany({});
  await User.deleteMany({});
});

describe('Authorization Tests', () => {
  test('user role cannot assign todo', async () => {
    const { token, user } = await registerAndLogin('User One', 'user1@test.com');
    const { user: targetUser } = await registerAndLogin(
      'User Two',
      'user2@test.com'
    );

    const todo = await Todo.create({
      title: 'Task',
      createdBy: user._id,
    });

    const res = await request(app)
      .patch(`/api/todos/${todo._id}/assign`)
      .set('Authorization', `Bearer ${token}`)
      .send({ assignedTo: targetUser._id });

    expect(res.statusCode).toBe(403);
  });

  test('manager role can assign todo', async () => {
    const managerAuth = await registerAndLogin('Manager', 'manager@test.com');
    managerAuth.user.role = 'manager';
    await managerAuth.user.save();

    const { user: normalUser } = await registerAndLogin(
      'Normal User',
      'normal@test.com'
    );

    const todo = await Todo.create({
      title: 'Task by manager',
      createdBy: managerAuth.user._id,
    });

    const res = await request(app)
      .patch(`/api/todos/${todo._id}/assign`)
      .set('Authorization', `Bearer ${managerAuth.token}`)
      .send({ assignedTo: normalUser._id });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('admin role can access admin users route', async () => {
    const adminAuth = await registerAndLogin('Admin', 'admin@test.com');
    adminAuth.user.role = 'admin';
    await adminAuth.user.save();

    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminAuth.token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('admin role can access analytics and export', async () => {
    const adminAuth = await registerAndLogin('Admin Two', 'admin2@test.com');
    adminAuth.user.role = 'admin';
    await adminAuth.user.save();

    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminAuth.token}`);

    const exportRes = await request(app)
      .get('/api/admin/export/todos')
      .set('Authorization', `Bearer ${adminAuth.token}`);

    expect(analyticsRes.statusCode).toBe(200);
    expect(exportRes.statusCode).toBe(200);
  });

  test('manager cannot access admin-only routes', async () => {
    const managerAuth = await registerAndLogin('Manager Two', 'manager2@test.com');
    managerAuth.user.role = 'manager';
    await managerAuth.user.save();

    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${managerAuth.token}`);

    expect(res.statusCode).toBe(403);
  });

  test('missing token blocks protected todo route', async () => {
    const res = await request(app).get('/api/todos');
    expect(res.statusCode).toBe(401);
  });
});
