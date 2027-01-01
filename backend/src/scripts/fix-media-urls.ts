import 'dotenv/config';
import mongoose from 'mongoose';

const MONGO_URI = process.env.MONGO_URI as string;
const FROM_PREFIX_REGEX = /^https?:\/\/st-api\.torquetoyzz\.com\/api\/v1\/media\//;
const TO_PREFIX = (process.env.PUBLIC_API_URL || 'https://api.torquetoyzz.com').replace(/\/+$/, '') + '/api/v1/media/';

const TARGET_COLLECTIONS = ['products', 'categories', 'orders', 'carts', 'users', 'settings'];

function replaceUrlsDeep(value: any): { value: any; changed: boolean } {
  if (typeof value === 'string') {
    if (FROM_PREFIX_REGEX.test(value)) {
      return { value: value.replace(FROM_PREFIX_REGEX, TO_PREFIX), changed: true };
    }
    return { value, changed: false };
  }

  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map((item) => {
      const res = replaceUrlsDeep(item);
      if (res.changed) changed = true;
      return res.value;
    });
    return { value: next, changed };
  }

  if (
    value &&
    typeof value === 'object' &&
    !(value instanceof Date) &&
    !(value instanceof mongoose.Types.ObjectId) &&
    !Buffer.isBuffer(value) &&
    value._bsontype === undefined
  ) {
    let changed = false;
    const next: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      const res = replaceUrlsDeep(v);
      if (res.changed) changed = true;
      next[k] = res.value;
    }
    return { value: next, changed };
  }

  return { value, changed: false };
}

const fixMediaUrls = async () => {
  if (!MONGO_URI) {
    console.error('❌ MONGO_URI is not defined in environment variables.');
    process.exit(1);
  }

  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    const db = mongoose.connection.db!;
    console.log(`✅ Connected to MongoDB (${mongoose.connection.host})`);
    console.log(`🔁 Replacing st-api.torquetoyzz.com media URLs -> ${TO_PREFIX}\n`);

    let totalUpdated = 0;

    for (const colName of TARGET_COLLECTIONS) {
      const col = db.collection(colName);
      const docs = await col.find({}).toArray();
      let updatedCount = 0;

      for (const doc of docs) {
        const { _id, ...rest } = doc;
        const { value: updatedFields, changed } = replaceUrlsDeep(rest);
        if (changed) {
          await col.replaceOne({ _id }, { _id, ...updatedFields });
          updatedCount++;
          totalUpdated++;
        }
      }

      console.log(`📦 ${colName}: updated ${updatedCount} / ${docs.length} doc(s)`);
    }

    console.log(`\n✅ Migration complete. Total documents updated: ${totalUpdated}`);
  } catch (err) {
    console.error('❌ Media URL migration failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
};

fixMediaUrls();
