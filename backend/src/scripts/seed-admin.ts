import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '@db/models/user.model.ts';

dotenv.config({ path: process.env.ENV_FILE || '.env' });

const MONGO_URI = process.env.MONGO_URI as string;

const ADMIN_CONFIG = {
  name: process.env.ADMIN_NAME || 'Super Admin',
  email: process.env.ADMIN_EMAIL || 'admin@torquetoyz.com',
  phone: process.env.ADMIN_PHONE || '9999999999',
  password: process.env.ADMIN_PASSWORD || 'Password@123',
};

const seedAdmin = async () => {
  if (!MONGO_URI) {
    console.error('❌ MONGO_URI is not defined in environment variables.');
    process.exit(1);
  }

  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB.');

    const existing = await User.findOne({ email: ADMIN_CONFIG.email, deleted: false });

    if (existing) {
      if (existing.role !== 'admin' || !existing.active) {
        existing.role = 'admin';
        existing.active = true;
        await existing.save();
        console.log(`✅ Updated existing user to active admin: ${existing.email} (${existing.login_id})`);
      } else {
        console.log(`ℹ️  Admin already exists: ${existing.email} (${existing.login_id})`);
      }
      return;
    }

    const admin = await new User({
      name: ADMIN_CONFIG.name,
      email: ADMIN_CONFIG.email,
      phone: ADMIN_CONFIG.phone,
      password: ADMIN_CONFIG.password,
      role: 'admin',
      address: {
        door: '1A',
        street: 'HQ Tech Park',
        city: 'Admin City',
        pincode: 110001,
      },
      addresses: [
        {
          label: 'HQ Office',
          name: ADMIN_CONFIG.name,
          phone: ADMIN_CONFIG.phone,
          door: '1A',
          street: 'HQ Tech Park',
          city: 'Admin City',
          pincode: 110001,
          is_default: true,
        },
      ],
    }).save();

    console.log(`✅ Created admin user:`);
    console.log(`   Email:    ${admin.email}`);
    console.log(`   Login ID: ${admin.login_id}`);
    console.log(`   Username: ${admin.username}`);
    console.log(`   Password: ${ADMIN_CONFIG.password}`);
  } catch (err) {
    console.error('❌ Admin seeding failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
};

seedAdmin();
