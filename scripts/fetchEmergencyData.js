import mongoose from 'mongoose';
import dotenv from 'dotenv';
import EmergencyInfo from '../src/models/EmergencyInfo.js';
import countryToISO from './utils/countryToISO.js';

// Load environment variables
dotenv.config();

async function fetchEmergencyData(isoCode) {
  const res = await fetch(`https://emergencynumberapi.com/api/country/${isoCode}`);
  if (!res.ok) throw new Error(`API call failed for ${isoCode}`);
  const { data } = await res.json();
  return data;
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected');

  await EmergencyInfo.syncIndexes();


  const countries = Object.keys(countryToISO);

  for (const country of countries) {
    const slug = countryToISO[country];
    if (!slug) {
      console.warn(`No ISO code for: ${country}`);
      continue;
    }

    try {
      const data = await fetchEmergencyData(slug);
      const entry = new EmergencyInfo({
        country,
        slug,
        emergencyInfo: {
          ambulance: data.ambulance,
          fire: data.fire,
          police: data.police,
          dispatch: data.dispatch,
          member_112: data.member_112,
          localOnly: data.localOnly,
          nodata: data.nodata,
        }
      });

      await entry.save();
      console.log(`Saved: ${country}`);
    } catch (err) {
      console.error(`Error for ${country}:`, err.message);
    }
  }

  await mongoose.disconnect();
  console.log('All done!');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
