import dotenv from 'dotenv';
dotenv.config();
import Country from '../src/models/Country.js';
import City from '../src/models/City.js';
import mongoose from 'mongoose';
import fs from 'fs/promises';

async function testing() {
  await mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
  const rawData = fs.readFileSync('src/data/emergencyInfo.json', 'utf-8');
  const jsonCountries = JSON.parse(rawData);

  const jsonCountryNames = new Set();
  const notFoundInDB = [];

  for (const entry of jsonCountries) {
    const { country, emergencyInfo } = entry;
    if (!country || !emergencyInfo) continue;

    jsonCountryNames.add(country);

    const updatedEmergencyInfo = {
      ambulance: { all: emergencyInfo.ambulance?.all || [] },
      fire: { all: emergencyInfo.fire?.all || [] },
      police: { all: emergencyInfo.police?.all || [] },
      dispatch: { all: emergencyInfo.dispatch?.all || [] },
      member_112: emergencyInfo.member_112 || false,
      localOnly: emergencyInfo.localOnly || false,
    };

    const result = await Country.findOneAndUpdate(
      { country },
      { $set: { emergencyInfo: updatedEmergencyInfo } },
      { new: true }
    );

    if (result) {
      console.log(`✅ Updated: ${country}`);
    } else {
      console.warn(`⚠️ Not found in DB: ${country}`);
      notFoundInDB.push(country);
    }
  }

  // Compare against DB countries
  const dbCountries = await Country.find({}, 'country');
  const dbCountryNames = dbCountries.map((doc) => doc.country);
  const notFoundInJSON = dbCountryNames.filter((c) => !jsonCountryNames.has(c));

  console.log('\n🔍 Summary');
  console.log('------------------------------');

  console.log('\n❌ Countries in JSON not found in DB:');
  console.log(
    notFoundInDB.length > 0 ? notFoundInDB.join(', ') : '✅ All found'
  );

  console.log('\n❌ Countries in DB not found in JSON:');
  console.log(
    notFoundInJSON.length > 0 ? notFoundInJSON.join(', ') : '✅ All matched'
  );

  await mongoose.disconnect();
  console.log('\n🔌 Disconnected from MongoDB');
}

// Load cities from a JSON file
async function loadCitiesFromFile(filepath) {
  const fileData = await fs.readFile(filepath, 'utf-8');
  const cities = JSON.parse(fileData);
  return cities;
}

async function updateCityData(cityData) {
  const result = await City.findOneAndUpdate(
    { city: cityData.city },
    {
      $set: {
        summary: cityData.summary,
        image: cityData.image,
      },
    },
    { new: true }
  );

  if (result) {
    console.log(`✅ Updated: ${cityData.city}`);
  } else {
    console.warn(`⚠️ Not found: ${cityData.city}`);
  }
}

async function loadPowerFromFile(filepath) {
  const fileData = await fs.readFile(filepath, 'utf-8');
  const powers = JSON.parse(fileData);
  return powers;
}

async function updatePowerData(powerData) {
  const result = await Country.findOneAndUpdate(
    { country: powerData.country },
    {
      $set: {
        'internet.powerPlugType.plugTypes': powerData.plugTypes,
        'internet.powerPlugType.voltage': powerData.voltage,
        'internet.powerPlugType.frequency': powerData.frequency,
      },
    },
    { new: true }
  );

  if (result) {
    console.log(`✅ Updated: ${powerData.country}`);
  } else {
    console.warn(`⚠️ Not found: ${powerData.country}`);
  }
}

async function loadSimsFromFile(filepath) {
  const fileData = await fs.readFile(filepath, 'utf-8');
  const sims = JSON.parse(fileData);
  return sims;
}

async function updateSimsData(simsData) {
  const result = await Country.findOneAndUpdate(
    { country: simsData.country },
    {
      $set: {
        'internet.simOptions.carriers': simsData.carriers,
        'internet.simOptions.networkSpeed': simsData.networkSpeed,
        'internet.simOptions.registrationProcess': simsData.registrationProcess,
      },
    },
    { new: true }
  );

  if (result) {
    console.log(`✅ Updated: ${simsData.country}`);
  } else {
    console.warn(`⚠️ Not found: ${simsData.country}`);
  }
}

async function updateTravelData() {
  const cities = await City.find({});

  for (const city of cities) {
    const input = `https://en.wikivoyage.org/wiki/${city.city}#Get_around`;

    await City.updateOne(
      { _id: city._id },
      { $set: { transportation: input } }
    );
  }
}

function fixImageLink(url) {
  if (!url || !url.includes('/thumb/')) return url;

  let fixed = url.replace('/thumb', '');
  let parts = fixed.split('/');
  // remove the last segment (size spec like 330px-...)
  parts.splice(parts.length - 1, 1);

  return parts.join('/');
}

async function loadTravelerTips(filepath) {
  const fileData = await fs.readFile(filepath, 'utf-8');
  const tips = JSON.parse(fileData);
  return tips;
}

async function updateTravelerTips(tipsData) {
  const result = await Country.findOneAndUpdate(
    { country: tipsData.country },
    {
      $set: {
        'tips.climateInfo': tipsData.climateInfo,
        'tips.healthInfo': tipsData.healthInfo,
        'tips.lawAndCultureInfo': tipsData.lawAndCultureInfo,
        'tips.safetyInfo': tipsData.safetyInfo,
      },
    },
    { new: true }
  );
  if (result) {
    console.log(`✅ Updated: ${tipsData.country}`);
  } else {
    console.warn(`⚠️ Not found: ${tipsData.country}`);
  }
}

async function main() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    await Country.updateMany(
      { tips: { $type: 'array' } },
      { $set: { tips: {} } }
    );
    const tipsData = await loadTravelerTips('./src/data/travelTips.json');
    for (let country of tipsData) {
      await updateTravelerTips(country);
    }
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

main();
