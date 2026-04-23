import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { describe, it, before, after, beforeEach } from "mocha";
import { expect } from "chai";
import Todo from "../../models/Todo.js";

let mongoServer;

before(async () => {

    //disconnect if already connected
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
}, 30000);

after(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});

beforeEach(async () => {
    await Todo.deleteMany({});
});

describe("Todo Model Tests", () => {

    it("should create a valid todo", async () => {
        const validTodo = new Todo({
            title: "Valid Todo",
            description: "This is a valid todo"
        });

        const savedTodo = await validTodo.save();

        expect(savedTodo._id).to.exist;
        expect(savedTodo.title).to.equal("Valid Todo");
        expect(savedTodo.completed).to.be.false;
        expect(savedTodo.priority).to.equal("medium");
    });

    it("should fail without required title", async () => {
        const todoWithoutTitle = new Todo({
            description: "No title"
        });

        let error;  
        try {
            await todoWithoutTitle.save();
        } catch (err) {
            error = err;
        }

        expect(error).to.exist;
        expect(error.errors.title).to.exist;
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

        expect(error).to.exist;
    });

    it('should have timestamps', async () => {
        const todo = new Todo({ title: 'Timestamped Todo' });
        const savedTodo = await todo.save();

        expect(savedTodo.createdAt).to.exist;
        expect(savedTodo.updatedAt).to.exist;
    });
});
