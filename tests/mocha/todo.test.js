import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { describe, it, before, after, beforeEach } from 'mocha';
import { expect } from 'chai';
import app from '../../app.js';
import Todo from '../../models/Todo.js';

let mongoServer;

before(async () => {

    //disconnect if already connected
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
});

after(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});

beforeEach(async () => {
    await Todo.deleteMany({});
});

describe('Todo API Tests', () => {

    describe('GET /api/todos', () => {
        it('should return empty array when no todos exist', async () => {
            const res = await request(app).get('/api/todos');

            expect(res.statusCode).to.equal(200);
            expect(res.body.success).to.be.true;
            expect(res.body.data).to.be.an('array').that.is.empty;
            expect(res.body.count).to.equal(0);
        });

        it('should return all todos', async () => {
            await Todo.create([
                { title: 'Test Todo 1', description: 'Description 1' },
                { title: 'Test Todo 2', description: 'Description 2' }
            ]);

            const res = await request(app).get('/api/todos');

            expect(res.statusCode).to.equal(200);
            expect(res.body.success).to.be.true;
            expect(res.body.count).to.equal(2);
            expect(res.body.data).to.have.lengthOf(2);
        });
    });

    describe('POST /api/todos', () => {
        it('should create a new todo', async () => {
            const newTodo = {
                title: 'New Test Todo',
                description: 'Test description',
                priority: 'high'
            };

            const res = await request(app)
                .post('/api/todos')
                .send(newTodo);

            expect(res.statusCode).to.equal(201);
            expect(res.body.success).to.be.true;
            expect(res.data.title).to.equal(newTodo.title);
            expect(res.body.dat.copmleted).to.be.false;
        });

        it('should fail title is missing', async () => {
            const res = await request(app)
                .post('/api/todos')
                .send({ description: 'No title' });

            expect(res.statusCode).to.equal(400);
            expect(res.body.success).to.be.false;
        });

        it('should fail when title is too short', async () => {
            const res = await request(app)
                .post('/api/todos')
                .send({ title: 'ab' });

            expect(res.statusCode).to.equal(400);
            expect(res.body.success).to.be.false;
        });
    });

    describe('GET /api/todos/:id', () => {
        it('it should return a specific todo', async () => {
            const todo = await Todo.create({ 
                title: 'Specific Todo', 
                description: 'Find me' 
            });

            const res = await request(app).get(`/api/todos/${todo._id}`);

            expect(res.statusCode).to.equal(200);
            expect(res.body.success).to.be.true;
            expect(res.body.data.title).to.equal(todo.title);
        });

        it('should return 404 for non-existent todo', async () => {
            const fakeId = new mongoose.Types.ObjectId();
            const res = await request(app).get(`/api/todos/${fakeId}`);

            expect(res.statusCode).to.equal(404);
            expect(res.body.success).to.be.false;
        });
    }); 

    describe('PUT /api/todos/:id', () => {
        it('should update a todo', async () => {
            const todo = await Todo.create({
                title: 'Original Title',
                description: 'Original Description'
            });     

            const updatedData = {
                title: 'Updated Title',
                description: 'Updated Description',
            };

            const res = await request(app)
                .put(`/api/todos/${todo._id}`)
                .send(updatedData);

            expect(res.statusCode).to.equal(200);
            expect(res.body.success).to.be.true;
            expect(res.body.data.title).to.equal(updatedData.title);
        });
    });

    describe('DELETE /api/todos/:id', () => {
        it('should delete a todo', async () => {
            const todo = await Todo.create({
                title: 'Todo to Delete',
                description: 'Will be deleted'
            });

            const res = await request(app).delete(`/api/todos/${todo._id}`);

            expect(res.statusCode).to.equal(200);
            expect(res.body.success).to.be.true;

            const deletedTodo = await Todo.findById(todo._id);
            expect(deletedTodo).to.be.null;
        });
    });

    describe('PATCH /api/todos/:id/toggle', () => {
        it('should toggle todo completion status', async () => {
            const todo = await Todo.create({
                title: 'Todo to Toggle',
                completed: false
            });

            const res = await request(app).patch(`/api/todos/${todo._id}/toggle`);

            expect(res.statusCode).to.equal(200);
            expect(res.body.success).to.be.true;
            expect(res.body.data.completed).to.be.true;
        });
    });
});