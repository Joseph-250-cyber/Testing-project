import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../app.js';
import Todo from '../../models/Todo.js';
import User from '../../models/User.js';

let mongoServer;
let authToken;
let userId;
let secondToken;
let secondUserId;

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

  const uniqueEmail = `adv-jest-${Date.now()}-${Math.floor(
    Math.random() * 10000
  )}@example.com`;
  const registerRes = await request(app).post('/api/auth/register').send({
    name: 'Advanced Jest User',
    email: uniqueEmail,
    password: 'Password1!',
  });

  authToken = registerRes.body.accessToken;
  userId = registerRes.body.data.id;

  const secondEmail = `adv-jest-second-${Date.now()}-${Math.floor(
    Math.random() * 10000
  )}@example.com`;
  const secondRegisterRes = await request(app).post('/api/auth/register').send({
    name: 'Second Advanced User',
    email: secondEmail,
    password: 'Password1!',
  });
  secondToken = secondRegisterRes.body.accessToken;
  secondUserId = secondRegisterRes.body.data.id;
});

describe('Advanced Todo Features - Jest', () => {
  test('filters todos by status and category', async () => {
    await Todo.create([
      {
        title: 'Backend task',
        status: 'pending',
        category: 'work',
        createdBy: userId,
      },
      {
        title: 'Done task',
        status: 'completed',
        category: 'home',
        createdBy: userId,
      },
    ]);

    const res = await request(app)
      .get('/api/todos?status=completed&category=home')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.data[0].title).toBe('Done task');
  });

  test('searches todos with text query', async () => {
    await Todo.create([
      { title: 'Build API', description: 'Node backend', createdBy: userId },
      { title: 'Buy milk', description: 'Kitchen item', createdBy: userId },
    ]);

    const res = await request(app)
      .get('/api/todos?q=backend')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.data[0].title).toBe('Build API');
  });

  test('bulk updates multiple todos', async () => {
    const todos = await Todo.create([
      { title: 'Task 1', createdBy: userId },
      { title: 'Task 2', createdBy: userId },
    ]);

    const res = await request(app)
      .patch('/api/todos/bulk/update')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        todoIds: todos.map((todo) => todo._id),
        updates: { status: 'completed' },
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.modifiedCount).toBe(2);
  });

  test('supports cursor pagination', async () => {
    await Todo.create([
      { title: 'Page task 1', createdBy: userId },
      { title: 'Page task 2', createdBy: userId },
      { title: 'Page task 3', createdBy: userId },
    ]);

    const firstPage = await request(app)
      .get('/api/todos?limit=2')
      .set('Authorization', `Bearer ${authToken}`);

    const secondPage = await request(app)
      .get(`/api/todos?limit=2&cursor=${firstPage.body.pagination.nextCursor}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(firstPage.statusCode).toBe(200);
    expect(firstPage.body.data.length).toBe(2);
    expect(firstPage.body.pagination.hasNextPage).toBe(true);
    expect(secondPage.statusCode).toBe(200);
  });

  test('bulk update fails when payload is missing', async () => {
    const res = await request(app)
      .patch('/api/todos/bulk/update')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ updates: { status: 'completed' } });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('bulk delete fails when todoIds are missing', async () => {
    const res = await request(app)
      .delete('/api/todos/bulk/delete')
      .set('Authorization', `Bearer ${authToken}`)
      .send({});

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  test('assign todo fails when assignedTo is missing', async () => {
    const todo = await Todo.create({ title: 'Assign missing target', createdBy: userId });
    const manager = await User.findById(userId);
    manager.role = 'manager';
    await manager.save();

    const loginRes = await request(app).post('/api/auth/login').send({
      email: (await User.findById(userId)).email,
      password: 'Password1!',
    });

    const res = await request(app)
      .patch(`/api/todos/${todo._id}/assign`)
      .set('Authorization', `Bearer ${loginRes.body.accessToken}`)
      .send({});

    expect(res.statusCode).toBe(400);
  });

  test('user cannot access another users todo', async () => {
    const todo = await Todo.create({
      title: 'Other user todo',
      createdBy: userId,
    });

    const res = await request(app)
      .get(`/api/todos/${todo._id}`)
      .set('Authorization', `Bearer ${secondToken}`);

    expect(res.statusCode).toBe(403);
  });

  test('marks completedAt when todo is completed', async () => {
    const todo = await Todo.create({
      title: 'Complete me',
      createdBy: userId,
    });

    const res = await request(app)
      .patch(`/api/todos/${todo._id}/toggle`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.completedAt).toBeTruthy();
    expect(res.body.data.status).toBe('completed');
  });

  test('todo list endpoint responds fast enough', async () => {
    await Todo.create([{ title: 'Perf 1', createdBy: userId }]);

    const start = Date.now();
    const res = await request(app)
      .get('/api/todos')
      .set('Authorization', `Bearer ${authToken}`);
    const duration = Date.now() - start;

    expect(res.statusCode).toBe(200);
    expect(duration).toBeLessThan(1000);
  });
});
