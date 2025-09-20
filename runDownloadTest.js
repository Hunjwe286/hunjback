const connectDB = require('./config/db');
const app = require('./server');
const request = require('supertest');
const Job = require('./models/Job');
const Application = require('./models/Application');

async function main() {
  try {
    await connectDB();

    // Create a dummy user to be the postedBy (Job requires postedBy)
    const dummyUser = await require('./models/User').create({ email: `poster-${Date.now()}@example.com`, password: 'PosterPass1!' });

    // Create a job to reference
    const job = await Job.create({
      title: 'Test Job for Download',
      company: 'TestCo',
      location: 'Remote',
      description: 'Desc',
      requirements: 'Reqs',
      applicationDeadline: new Date(Date.now() + 7 * 24 * 3600 * 1000),
      postedBy: dummyUser._id
    });

    // Create an application with a local upload path (could be cloudinary URL)
    const appDoc = await Application.create({
      job: job._id,
      applicant: job._id, // arbitrary ObjectId for test
      firstName: 'Test',
      lastName: 'User',
      email: 'testuser@example.com',
      phoneNumber: '123456789',
      idNumber: 'ID123',
      resume: '/uploads/test-resume.pdf'
    });

    const agent = request(app);

    // Login as admin (must exist)
    const loginRes = await agent.post('/api/auth/login').send({ email: 'ibrahimkamal198@gmail.com', password: 'Ksql#28607188' });
    console.log('Login status', loginRes.status);
    if (!loginRes.body.token) {
      console.error('Admin login failed, cannot test download');
      process.exit(1);
    }
    const token = loginRes.body.token;

    // Call download endpoint
    const dlRes = await agent.get(`/api/admin/applications/${appDoc._id}/download/resume`).set('Authorization', 'Bearer ' + token);
    console.log('Download endpoint status:', dlRes.status);
    console.log('Redirect/Location header:', dlRes.headers.location || dlRes.headers.Location || 'none');

    process.exit(0);
  } catch (err) {
    console.error('Error in runDownloadTest:', err && err.message ? err.message : err);
    process.exit(1);
  }
}

main();
