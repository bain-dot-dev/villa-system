require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');

const seedAdmin = async () => {
  await mongoose.connect(process.env.MONGO_URI, { dbName: 'villa_system' });

  const existing = await User.findOne({ role: 'admin' });
  if (existing) {
    console.log('Admin user already exists');
    process.exit(0);
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, salt);

  await User.create({
    name: 'Admin',
    email: process.env.ADMIN_EMAIL,
    password: hashedPassword,
    role: 'admin'
  });

  console.log('Admin user created successfully');
  process.exit(0);
};

seedAdmin().catch(function(err) {
  console.error(err);
  process.exit(1);
});
