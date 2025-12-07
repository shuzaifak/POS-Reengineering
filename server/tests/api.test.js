process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'testsecret';

const assert = require('assert');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../server');
const connectDB = require('../config/database');
const { Employee, Item } = require('../models');

async function seedData() {
    await Employee.create({
        username: '110001',
        name: 'Test Admin',
        position: 'Admin',
        password: 'password123'
    });

    await Item.create({
        itemId: 2000,
        name: 'Test Item',
        price: 10,
        quantity: 5,
        itemType: 'sale'
    });
}

async function runApiFlow() {
    const mongoServer = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongoServer.getUri();
    await connectDB();

    await seedData();

    // Login
    const loginRes = await request(app)
        .post('/api/auth/login')
        .send({ username: '110001', password: 'password123' });
    assert.strictEqual(loginRes.status, 200);
    const token = loginRes.body.token;
    assert.ok(token, 'Missing JWT token from login');

    const authHeader = { Authorization: `Bearer ${token}` };

    // Inventory fetch
    const invRes = await request(app)
        .get('/api/inventory')
        .set(authHeader);
    assert.strictEqual(invRes.status, 200);
    assert.ok(Array.isArray(invRes.body.items));
    assert.ok(invRes.body.items.length >= 1);

    // Create transaction
    const txCreate = await request(app)
        .post('/api/transactions')
        .set(authHeader)
        .send({ type: 'sale', state: 'PA' });
    assert.strictEqual(txCreate.status, 201);
    const txId = txCreate.body.transaction._id;

    // Add item to transaction
    const addItem = await request(app)
        .post(`/api/transactions/${txId}/items`)
        .set(authHeader)
        .send({ itemId: 2000, quantity: 2 });
    assert.strictEqual(addItem.status, 200);

    // Complete transaction
    const complete = await request(app)
        .post(`/api/transactions/${txId}/complete`)
        .set(authHeader)
        .send({ method: 'cash', amount: 25 });
    assert.strictEqual(complete.status, 200);
    assert.strictEqual(complete.body.transaction.status, 'completed');

    await mongoose.disconnect();
    await mongoServer.stop();
}

module.exports = { runApiFlow };
