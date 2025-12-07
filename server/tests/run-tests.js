process.env.NODE_ENV = 'test';

const { runSmoke } = require('./smoke');
const { runApiFlow } = require('./api.test');

async function main() {
    try {
        await runSmoke();
        console.log('Smoke tests passed.');

        await runApiFlow();
        console.log('API flow tests passed.');

        process.exit(0);
    } catch (err) {
        console.error('Tests failed:', err);
        process.exit(1);
    }
}

main();
