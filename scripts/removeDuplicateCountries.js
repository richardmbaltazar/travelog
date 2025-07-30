import mongoose from 'mongoose';
import dotenv from 'dotenv';
import EmergencyInfo from '../src/models/EmergencyInfo.js';

dotenv.config();

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const all = await EmergencyInfo.find({});
  const seen = new Set();
  const duplicates = [];

  for (const doc of all) {
    if (seen.has(doc.country)) {
      duplicates.push(doc._id);
    } else {
      seen.add(doc.country);
    }
  }

  if (duplicates.length > 0) {
    await EmergencyInfo.deleteMany({ _id: { $in: duplicates } });
    console.log(`Deleted ${duplicates.length} duplicate entries.`);
  } else {
    console.log('No duplicates found.');
  }

  await mongoose.disconnect();
  console.log('Done.');
}

main().catch(err => {
  console.error('Cleanup failed:', err);
  process.exit(1);
});
