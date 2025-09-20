const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');
const ContactMessage = require('../models/ContactMessage');

describe('POST /api/contact', () => {
  let mongoServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  afterEach(async () => {
    await ContactMessage.deleteMany({});
  });

  test('should create a contact message', async () => {
    const payload = { name: 'Test User', email: 'test@example.com', subject: 'Hello', message: 'This is a test' };
    const res = await request(app).post('/api/contact').send(payload).expect(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body.data).toHaveProperty('_id');
    expect(res.body.data.email).toBe(payload.email);

    // verify saved in db
    const saved = await ContactMessage.findById(res.body.data._id).lean();
    expect(saved).not.toBeNull();
    expect(saved.email).toBe(payload.email);
  });
});
