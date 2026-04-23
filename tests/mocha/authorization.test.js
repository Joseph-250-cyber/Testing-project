import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { describe, it, before, after, beforeEach } from 'mocha';
import { expect } from 'chai';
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

describe('Authorization Tests', () => {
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
  });

  it('user role cannot assign todo', async () => {
    const { token, user } = await registerAndLogin('User One', 'user1@mocha.com');
    const { user: targetUser } = await registerAndLogin(
      'User Two',
      'user2@mocha.com'
    );

    const todo = await Todo.create({
      title: 'Task',
      createdBy: user._id,
    });

    const res = await request(app)
      .patch(`/api/todos/${todo._id}/assign`)
      .set('Authorization', `Bearer ${token}`)
      .send({ assignedTo: targetUser._id });

    expect(res.statusCode).to.equal(403);
  });

  it('manager role can assign todo', async () => {
    const managerAuth = await registerAndLogin('Manager', 'manager@mocha.com');
    managerAuth.user.role = 'manager';
    await managerAuth.user.save();

    const { user: normalUser } = await registerAndLogin(
      'Normal User',
      'normal@mocha.com'
    );

    const todo = await Todo.create({
      title: 'Task by manager',
      createdBy: managerAuth.user._id,
    });

    const res = await request(app)
      .patch(`/api/todos/${todo._id}/assign`)
      .set('Authorization', `Bearer ${managerAuth.token}`)
      .send({ assignedTo: normalUser._id });

    expect(res.statusCode).to.equal(200);
    expect(res.body.success).to.equal(true);
  });
});
