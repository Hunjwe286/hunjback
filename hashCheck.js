const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();
const User = require('./models/User');

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected for hash check');

  // Clean up any existing test user
  await User.deleteOne({ email: 'hashcheck@example.com' });

  const raw = 'TestPass123!';
  const u = await User.create({ email: 'hashcheck@example.com', password: raw });
  console.log('Created user id', u._id);

  const fetched = await User.findOne({ email: 'hashcheck@example.com' }).select('+password');
  console.log('Stored password hash:', fetched.password);

  // Confirm it's not equal to raw
  console.log('Matches raw?', fetched.password === raw);

  await mongoose.disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
