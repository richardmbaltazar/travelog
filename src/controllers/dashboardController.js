import { connectDB } from '@/lib/mongoose';
import { getPhrasesLanguageName } from './languagePhraseController';
import { getCurrentWeather } from './weatherController';
import { getPlaceDetails } from './mapsController';
import City from '@/models/City';
import Country from '@/models/Country';
import Trip from '@/models/Trip';
import * as ics from 'ics';
import * as fs from 'fs';
import path from 'path';

async function getCityInfo(city) {
  const data = await City.findOne({ city: city }).lean();
  const weather = await getCurrentWeather(city);
  data.weather = weather;

  const phrases = [];

  for (const language of data.language) {
    const curr = await getPhrasesLanguageName(language);
    phrases.push(curr);
  }
  data.languagePhrases = phrases;
  return data;
}

async function getCountryInfo(country) {
  const data = await Country.findOne({ country: country }).lean();
  return data;
}

export async function getAllDestinationInfo(city) {
  await connectDB();
  const cityInfo = await getCityInfo(city);
  const countryInfo = await getCountryInfo(cityInfo.country);

  const template = {
    city: city,
    date: new Date(),
  };

  const result = { ...template, ...cityInfo, ...countryInfo };

  return result;
}

function getICSConfig(
  startTime,
  endTime,
  title,
  description,
  location,
  geoLat,
  geoLon
) {
  return {
    start: startTime,
    end: endTime,
    title: title,
    description: description,
    location: location,
    geo: { lat: geoLat, lon: geoLon },
    status: 'CONFIRMED',
    busyStatus: 'BUSY',
    startInputType: 'utc',
    endInputType: 'utc',
  };
}

export async function generateTripPlan(city) {
  await connectDB();
  const cityInfo = await getCityInfo(city);
  const countryInfo = await getCountryInfo(cityInfo.country);
  const tripInfo = await Trip.find({ destination: cityInfo['_id'] }).lean(); // Example trip ID
  let trips = [];
  for (let i = 0; i < tripInfo.length; i++) {
    const tripInfoTemp = tripInfo[i];
    const plans = tripInfoTemp['planner'] || [];
    for (let j = 0; j < plans.length; j++) {
      const plan = plans[j];
      const placeId = plan.placeId || '';
      const placeDetail = await getPlaceDetails(placeId); // Assuming this function fetches place details
      const startDate = plan.startTime ? new Date(plan.startTime) : new Date();
      const endDate = plan.endTime ? new Date(plan.endTime) : new Date();
      const tripStart = [
        startDate.getUTCFullYear(),
        startDate.getUTCMonth() + 1,
        startDate.getUTCDate(),
        startDate.getUTCHours(),
        startDate.getUTCMinutes(),
      ];
      const tripEnd = [
        endDate.getUTCFullYear(),
        endDate.getUTCMonth() + 1,
        endDate.getUTCDate(),
        endDate.getUTCHours(),
        endDate.getUTCMinutes(),
      ];
      const tripTitle = `placeIdTitle`; // Placeholder for placeId title
      const geoLat = placeDetail.location.latitude; // Placeholder for latitude
      const geoLon = placeDetail.location.longitude; // Placeholder for longitude
      const tripDescription = tripInfoTemp.notes || ``;
      const tripLocation = `${city}, ${countryInfo.country}`;
      const trip = await getICSConfig(
        tripStart,
        tripEnd,
        tripTitle,
        tripDescription,
        tripLocation,
        geoLat,
        geoLon
      );
      trips.push(trip);
    }
  }
  const { error, value } = await ics.createEvents(trips);
  const icsDir = path.resolve(process.cwd(), './src/controllers/tempICSs');

  if (error) {
    console.error(error);
    throw new Error('Failed to create ICS event: ' + error);
  }
  fs.writeFileSync(icsDir + `/${city}.ics`, value);

  return {
    icsFilePath: icsDir,
  };
}
