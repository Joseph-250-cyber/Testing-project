import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../app.js';
import Todo from '../../models/Todo.js';

let mongoServer;

beforeAll(async () => {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }

    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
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
});

describe('Todo API Tests', () => {

    describe('GET /api/todos', () => {
        it('should return empty array when no todos exist', async () => {
            const res = await request(app).get('/api/todos');

            expect(res.statusCode).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toEqual([]);
            expect(res.body.count).toBe(0);
        });
        
        it('should return all todos', async () => {
            await Todo.create([
                { title: 'Test Todo 1', description: 'Description 1' },
                { title: 'Test Todo 2', description: 'Description 2' }
            ]);

            const res = await request(app).get('/api/todos');

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.count).toBe(2);
            expect(res.body.data.length).toBe(2);
        });
    });

    describe('POST /api/todos', () => {
        it('should create a new todo', async () => {
          const newTodo = {
            title: 'New Test Todo',
            description: 'Test Description',
            priority: 'high',
          };
          
          const res = await request(app)
            .post('/api/todos')
            .send(newTodo);

            expect(res.statusCode).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.title).toBe(newTodo.title);
            expect(res.body.data.completed).toBe(false);
        });

        it('should fail when title is missing', async () => {
            const res = await request(app)
                .post('/api/todos')
                .send({ description: 'No title' });

                expect(res.statusCode).toBe(400);
                expect(res.body.success).toBe(false);
        });

        it('should fail when title is too short', async () => {
            const res = await request(app)
                .post('/api/todos')
                .send({ title: 'abc' });

                expect(res.statusCode).toBe(400);
                expect(res.body.success).toBe(false);
        });
    });

    describe('GET /api/todos/:id', () => {
        it('should return a specific todo', async () => {
            const todo = await Todo.create({ 
                title: 'Specific Todo',
                description: 'Find me'
            });

            const res = await request(app).get(`/api/todos/${todo._id}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.title).toBe(todo.title);
        });

        it('should return 404 for non-existent todo', async () => {
            const fakeId = new mongoose.Types.ObjectId();
            const res = await request(app).get(`/api/todos/${fakeId}`);

            expect(res.statusCode).toBe(404);
            expect(res.body.success).toBe(false);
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

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.title).toBe(updatedData.title);
        });
    });

    describe('DELETE /api/todos/:id', () => {
        it('should delete a todo', async () => {
            const todo = await Todo.create({
                title: 'Todo to delete',
                description: 'Will be deleted'
            });

            const res = await request(app).delete(`/api/todos/${todo._id}`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);

            const deletedTodo = await Todo.findById(todo._id);
            expect(deletedTodo).toBeNull();
        });
    });

    describe('PATCH /api/todos/:id/toggle', () => {
        it('should toggle todo completion status', async () => {
            const todo = await Todo.create({
                title: 'Todo to toggle',
                completed: false
            });

            const res = await request(app).patch(`/api/todos/${todo._id}/toggle`);

            expect(res.statusCode).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data.completed).toBe(true);
        });
    });
});