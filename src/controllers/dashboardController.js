import { connectDB } from '@/lib/mongoose';
import { getPhrasesLanguageName } from './languagePhraseController';
import { getCurrentWeather } from './weatherController';
import City from '@/models/City';
import Country from '@/models/Country';
import Trip from '@/models/Trip';
// import * as ics from 'ics';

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
  durationHours,
  durationMinutes,
  title,
  description,
  location,
  geoLat,
  geoLon
) {
  return {
    start: startTime,
    duration: { hours: durationHours, minutes: durationMinutes },
    title: title,
    description: description,
    location: location,
    geo: { lat: geoLat, lon: geoLon },
    status: 'CONFIRMED',
    busyStatus: 'BUSY',
  };
}

export async function generateTripPlan(city) {
  await connectDB();
  const cityInfo = await getCityInfo(city);
  const countryInfo = await getCountryInfo(cityInfo.country);
  const tripInfo = await Trip.findOne({ destination: cityInfo['_id'] }).lean(); // Example trip ID
  console.log(tripInfo);

  const tripTitle = `Trip to ${city}`;
  const tripDescription =
    tripInfo.notes || `A trip to explore ${city} and its attractions.`;
  const tripLocation = `${city}, ${countryInfo.country}`;
  const geoLat = cityInfo.latitude;
  const geoLon = cityInfo.longitude;

  // Example start time and duration
  const startTime = [2025, 5, 1, 10, 0]; // Year, Month, Day, Hour, Minute
  const durationHours = 2;
  const durationMinutes = 30;

  const eventConfig = getICSConfig(
    startTime,
    durationHours,
    durationMinutes,
    tripTitle,
    tripDescription,
    tripLocation,
    geoLat,
    geoLon
  );

  // const { error, value } = await ics.createEvent(eventConfig);

  // if (error) {
  //   throw new Error('Failed to create ICS event: ' + error);
  // }

  return eventConfig;
}
