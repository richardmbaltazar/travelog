// scripts/addMissingEmergencyInfos.js

import 'dotenv/config.js';
import mongoose from 'mongoose';
import EmergencyInfo from '../src/models/EmergencyInfo.js';

try {
  await mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
  console.log('✅ Connected to MongoDB');

  const missingEntries = [
    {
      country: "Malaysia",
      slug: "MY",
      emergencyInfo: {
        police: { all: ["999"], gsm: null, fixed: null },
        fire: { all: ["994"], gsm: null, fixed: null },
        ambulance: { all: ["999"], gsm: null, fixed: null },
        dispatch: { all: [""], gsm: null, fixed: null },
        member_112: false,
        localOnly: false,
        nodata: false
      }
    },
    {
      country: "Canada",
      slug: "CA",
      emergencyInfo: {
        police: { all: ["911"], gsm: null, fixed: null },
        fire: { all: ["911"], gsm: null, fixed: null },
        ambulance: { all: ["911"], gsm: null, fixed: null },
        dispatch: { all: [""], gsm: null, fixed: null },
        member_112: true,
        localOnly: false,
        nodata: false
      }
    },
    {
      country: "Australia",
      slug: "AU",
      emergencyInfo: {
        police: { all: ["000"], gsm: null, fixed: null },
        fire: { all: ["000"], gsm: null, fixed: null },
        ambulance: { all: ["000"], gsm: null, fixed: null },
        dispatch: { all: [""], gsm: null, fixed: null },
        member_112: true,
        localOnly: false,
        nodata: false
      }
    },
    {
      country: "South Africa",
      slug: "ZA",
      emergencyInfo: {
        police: { all: ["10111"], gsm: null, fixed: null },
        fire: { all: ["10177"], gsm: null, fixed: null },
        ambulance: { all: ["10177"], gsm: null, fixed: null },
        dispatch: { all: [""], gsm: null, fixed: null },
        member_112: false,
        localOnly: false,
        nodata: false
      }
    }
  ];

  const results = await EmergencyInfo.insertMany(missingEntries);
  console.log(`Inserted ${results.length} new emergency info entries.`);
} catch (err) {
  console.error('Error:', err);
} finally {
  await mongoose.disconnect();
  console.log('Disconnected from MongoDB');
}
