import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '@db/models/user.model.ts';
import { Counter } from '@db/models/counter.model.ts';

const MONGO_URI = process.env.MONGO_URI as string;

const ADMIN_CONFIG = {
  login_id: 'U-001',
  username: 'torquetoyzz',
  email: 'torquetoyzz@gmail.com',
  password: process.env.ADMIN_PASSWORD || 'Torquetoyzz@2025',
  name: process.env.ADMIN_NAME || 'Torque Toyzz Admin',
  phone: process.env.ADMIN_PHONE || '9999999999',
};

const flushDatabase = async () => {
  if (!MONGO_URI) {
    console.error('❌ MONGO_URI is not defined in environment variables.');
    process.exit(1);
  }

  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    const db = mongoose.connection.db!;
    console.log(`✅ Connected to MongoDB (${mongoose.connection.host})`);

    const existingAdmin = await User.findOne({
      $or: [
        { login_id: ADMIN_CONFIG.login_id },
        { email: ADMIN_CONFIG.email },
        { username: ADMIN_CONFIG.username },
      ],
    }).lean();

    const collections = await db.listCollections().toArray();
    for (const col of collections) {
      const result = await db.collection(col.name).deleteMany({});
      console.log(`🧹 Flushed ${col.name}: ${result.deletedCount} doc(s) removed`);
    }

    const hashedPassword = await bcrypt.hash(ADMIN_CONFIG.password, 10);

    const adminDoc: Record<string, any> = {
      name: existingAdmin?.name || ADMIN_CONFIG.name,
      login_id: ADMIN_CONFIG.login_id,
      username: ADMIN_CONFIG.username,
      email: ADMIN_CONFIG.email,
      phone: existingAdmin?.phone || ADMIN_CONFIG.phone,
      password: hashedPassword,
      role: 'admin',
      theme: existingAdmin?.theme || 'system',
      active: true,
      deleted: false,
      deletedAt: null,
      addresses: existingAdmin?.addresses || [],
      ...(existingAdmin?.profile ? { profile: existingAdmin.profile } : {}),
      createdAt: existingAdmin?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    if (existingAdmin?._id) {
      adminDoc._id = existingAdmin._id;
    }

    await db.collection('users').insertOne(adminDoc);
    await Counter.create({ key: 'user', value: 1 });

    const verified = await User.findOne({ login_id: ADMIN_CONFIG.login_id })
      .select('name login_id username email role active deleted')
      .lean();

    console.log('\n✅ Database flushed. Preserved admin user:');
    console.log(verified);
  } catch (err) {
    console.error('❌ Database flush failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
};

flushDatabase();
