import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { describe, it, before, after, beforeEach } from 'mocha';
import { expect } from 'chai';
import app from '../../app.js';
import Todo from '../../models/Todo.js';
import User from '../../models/User.js';

let mongoServer;
let authToken;
let userId;

describe('Advanced Todo Features - Mocha', () => {
  before(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }

    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }, 30000);

  after(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await Todo.deleteMany({});
    await User.deleteMany({});

    const uniqueEmail = `adv-mocha-${Date.now()}-${Math.floor(
      Math.random() * 10000
    )}@example.com`;
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Advanced Mocha User',
      email: uniqueEmail,
      password: 'Password1!',
    });

    authToken = registerRes.body.accessToken;
    userId = registerRes.body.data.id;
  });

  it('filters todos by status and category', async () => {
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

    expect(res.statusCode).to.equal(200);
    expect(res.body.count).to.equal(1);
    expect(res.body.data[0].title).to.equal('Done task');
  });

  it('bulk deletes multiple todos', async () => {
    const todos = await Todo.create([
      { title: 'Task 1', createdBy: userId },
      { title: 'Task 2', createdBy: userId },
    ]);

    const res = await request(app)
      .delete('/api/todos/bulk/delete')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        todoIds: todos.map((todo) => todo._id),
      });

    expect(res.statusCode).to.equal(200);
    expect(res.body.deletedCount).to.equal(2);
  });
});
