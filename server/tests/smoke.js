process.env.NODE_ENV = 'test';

const assert = require('assert');
const request = require('supertest');
const app = require('../server');

async function runSmoke() {
    const health = await request(app).get('/api/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.body.status, 'ok');

    const notFound = await request(app).get('/api/route-does-not-exist');
    assert.strictEqual(notFound.status, 404);
}

module.exports = { runSmoke };
