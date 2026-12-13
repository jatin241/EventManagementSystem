require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');

/**
 * Creates or promotes an admin user in MongoDB using environment variables.
 * Useful after provisioning a fresh cloud database (e.g., MongoDB Atlas).
 */
async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = (process.env.ADMIN_NAME || 'Admin').trim();

  if (!email || password.length < 6) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD (min 6 chars) environment variables are required'
    );
  }

  await connectDB(process.env.MONGODB_URI);

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') {
      existing.role = 'admin';
      await existing.save();
      console.log(`Promoted existing user ${email} to admin.`);
    } else {
      console.log(`Admin user ${email} already exists.`);
    }
  } else {
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'admin',
    });
    console.log(`Created admin user ${email}.`);
  }

  await mongoose.connection.close();
}

seedAdmin().catch(async (err) => {
  console.error('Admin seed failed:', err.message);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
