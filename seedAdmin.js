/**
 * SwachhSeva – Admin Seed Script
 * Run once: node seedAdmin.js
 * Creates a default admin account in the database.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User     = require('./models/User');
const connectDB = require('./config/db');

const ADMIN = {
  name:     'Super Admin',
  email:    'admin@swachhseva.in',
  phone:    '9999999999',
  password: 'Admin@1234',
  role:     'admin',
  ward:     'All',
  area:     'Municipal HQ'
};

(async () => {
  await connectDB();

  try {
    const existing = await User.findOne({ email: ADMIN.email });
    if (existing) {
      console.log('⚠️  Admin already exists:', ADMIN.email);
      console.log('   Role:', existing.role);
    } else {
      await User.create(ADMIN);
      console.log('✅ Admin account created successfully!');
      console.log('   Email   :', ADMIN.email);
      console.log('   Password:', ADMIN.password);
      console.log('   Role    : admin');
    }
  } catch (err) {
    console.error('❌ Error creating admin:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Database connection closed.');
    process.exit(0);
  }
})();
