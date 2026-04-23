import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { describe, it, before, after, beforeEach } from 'mocha';
import { expect } from 'chai';
import app from '../../app.js';
import User from '../../models/User.js';

let mongoServer;

describe('Auth API Tests', () => {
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
    await User.deleteMany({});
  });

  it('should register a user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Mocha User',
      email: 'mocha@example.com',
      password: 'Password1!',
    });

    expect(res.statusCode).to.equal(201);
    expect(res.body.success).to.be.true;
    expect(res.body.data.email).to.equal('mocha@example.com');
    expect(res.body.accessToken).to.exist;
  });

  it('should login a user', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Mocha Login User',
      email: 'mochalogin@example.com',
      password: 'Password1!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'mochalogin@example.com',
      password: 'Password1!',
    });

    expect(res.statusCode).to.equal(200);
    expect(res.body.success).to.be.true;
    expect(res.body.accessToken).to.exist;
  });
});
