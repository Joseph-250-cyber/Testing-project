import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../app.js';
import User from '../../models/User.js';

let mongoServer;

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
  await User.deleteMany({});
});

describe('Auth API Tests', () => {
  it('should fail registration when fields are missing', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'missing@example.com',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should fail registration when password is weak', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Weak Password User',
      email: 'weak@example.com',
      password: 'weakpass',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should register a user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'test@example.com',
      password: 'Password1!',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe('test@example.com');
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

  it('should login a user', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'login@example.com',
      password: 'Password1!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'Password1!',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeDefined();
  });

  it('should fail duplicate registration', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: 'duplicate@example.com',
      password: 'Password1!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Duplicate User',
      email: 'duplicate@example.com',
      password: 'Password1!',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('should lock account after 3 failed login attempts', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Lock User',
      email: 'lock@example.com',
      password: 'Password1!',
    });

    await request(app)
      .post('/api/auth/login')
      .send({ email: 'lock@example.com', password: 'Wrong1!' });
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'lock@example.com', password: 'Wrong1!' });
    const thirdAttempt = await request(app)
      .post('/api/auth/login')
      .send({ email: 'lock@example.com', password: 'Wrong1!' });

    const lockedAttempt = await request(app)
      .post('/api/auth/login')
      .send({ email: 'lock@example.com', password: 'Password1!' });

    expect(thirdAttempt.statusCode).toBe(401);
    expect(lockedAttempt.statusCode).toBe(423);
  });

  it('should get profile with token', async () => {
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Profile User',
      email: 'profile@example.com',
      password: 'Password1!',
    });

    const token = registerRes.body.accessToken;

    const res = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe('profile@example.com');
  });

  it('should refresh access token', async () => {
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Refresh User',
      email: 'refresh@example.com',
      password: 'Password1!',
    });

    const res = await request(app).post('/api/auth/refresh-token').send({
      refreshToken: registerRes.body.refreshToken,
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

  it('should reject invalid refresh token', async () => {
    const res = await request(app).post('/api/auth/refresh-token').send({
      refreshToken: 'invalid-token',
    });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should update profile name', async () => {
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Old Name',
      email: 'update-profile@example.com',
      password: 'Password1!',
    });

    const res = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${registerRes.body.accessToken}`)
      .send({ name: 'New Name' });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.name).toBe('New Name');
  });

  it('should change password', async () => {
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Change Password User',
      email: 'change-password@example.com',
      password: 'Password1!',
    });

    const changeRes = await request(app)
      .put('/api/auth/change-password')
      .set('Authorization', `Bearer ${registerRes.body.accessToken}`)
      .send({
        currentPassword: 'Password1!',
        newPassword: 'Password2@',
      });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'change-password@example.com',
      password: 'Password2@',
    });

    expect(changeRes.statusCode).toBe(200);
    expect(loginRes.statusCode).toBe(200);
  });

  it('should fail change password with wrong current password', async () => {
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Wrong Current Password User',
      email: 'wrong-current@example.com',
      password: 'Password1!',
    });

    const res = await request(app)
      .put('/api/auth/change-password')
      .set('Authorization', `Bearer ${registerRes.body.accessToken}`)
      .send({
        currentPassword: 'Wrong1!',
        newPassword: 'Password2@',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should logout user', async () => {
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Logout User',
      email: 'logout@example.com',
      password: 'Password1!',
    });

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${registerRes.body.accessToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should delete account', async () => {
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Delete User',
      email: 'delete-account@example.com',
      password: 'Password1!',
    });

    const deleteRes = await request(app)
      .delete('/api/auth/profile')
      .set('Authorization', `Bearer ${registerRes.body.accessToken}`);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'delete-account@example.com',
      password: 'Password1!',
    });

    expect(deleteRes.statusCode).toBe(200);
    expect(loginRes.statusCode).toBe(401);
  });
});
