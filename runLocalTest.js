const connectDB = require('./config/db');
const app = require('./server');
const request = require('supertest');

async function main() {
  try {
    console.log('Connecting to DB...');
    await connectDB();
    console.log('DB connected');

    const agent = request(app);

    // Login
    const loginRes = await agent
      .post('/api/auth/login')
      .send({ email: 'ibrahimkamal198@gmail.com', password: 'Ksql#28607188' })
      .set('Accept', 'application/json');

    console.log('LOGIN STATUS', loginRes.status);
    console.log('LOGIN BODY', loginRes.body);

    if (!loginRes.body.token) {
      console.error('No token returned - cannot continue');
      process.exit(1);
    }

    const token = loginRes.body.token;

    const adminRes = await agent
      .get('/api/admin/applications')
      .set('Authorization', 'Bearer ' + token)
      .set('Accept', 'application/json');

    console.log('ADMIN STATUS', adminRes.status);
    console.log('ADMIN BODY', JSON.stringify(adminRes.body, null, 2));

    process.exit(0);
  } catch (err) {
    console.error('Error in runLocalTest:', err && err.message ? err.message : err);
    process.exit(1);
  }
}

main();
