import mongose from 'mongoose';
import {MongoMemoryServer} from 'mongodb-memory-server';
import Todo from '../../models/Todo.js';

let mongoServer;

beforeAll(async () => {
    if (mongose.connection.readyState !== 0) {
        await mongose.disconnect();
    }

    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongose.connect(mongoUri);
}, 30000);

afterAll(async () => {
    if (mongose.connection.readyState !== 0) {
        await mongose.disconnect();
    }
    if (mongoServer) {
        await mongoServer.stop();
    }
}, 30000);

beforeEach(async () => {
    await Todo.deleteMany({});
});

describe('Todo Model Tests', () => {

    it('should create a valid todo', async () => {
        const validTodo = new Todo({
            title: 'Valid Todo',
            description: 'This is a valid todo'
        });

        const savedTodo = await validTodo.save();

        expect(savedTodo._id).toBeDefined();
        expect(savedTodo.title).toBe('Valid Todo');
        expect(savedTodo.completed).toBe(false);
        expect(savedTodo.priority).toBe('medium');
    });

    it('should fail without required title', async () => {
        const todoWithoutTitle = new Todo({
            description: 'No title'
        });

        let error;
        try {
            await todoWithoutTitle.save();
        } catch (err) {
            error = err;
        }

        expect(error).toBeDefined();
        expect(error.errors.title).toBeDefined();
    });

    it('should fail with title too short', async () => {
        const todoShortTitle = new Todo({
            title: 'ab'
        });

        let error;
        try {
            await todoShortTitle.save();
        } catch (err) {
            error = err;
        }

        expect(error).toBeDefined();
    });

    it('should have timestamps', async () => {
        const todo = new Todo({  title: 'Timestamps Todo' });
        const savedTodo = await todo.save();

        expect(savedTodo.createdAt).toBeDefined();
        expect(savedTodo.updatedAt).toBeDefined();
    });

    it('should validate priority enum', async () => {
        const todo = new Todo({
            title: 'Priority Todo',
            priority: 'urgent'
        });

        let error;
        try {
            await todo.save();
        } catch (err) {
            error = err;
        }

        expect(error).toBeDefined();    
    });

    it('should accept valid priority values', async () => {
        const lowTodo = await new Todo.create({
            title: 'Low Priority',
            priority: 'low'
        });
        const medTodo = await new Todo.create({
            title: 'Med Priority',
            priority: 'medium'
        });
        const highTodo = await new Todo.create({
            title: 'High Priority',
            priority: 'high'
        });

        expect(lowTodo.priority).toBe('low');
        expect(medTodo.priority).toBe('medium');
        expect(highTodo.priority).toBe('high');
    });
});