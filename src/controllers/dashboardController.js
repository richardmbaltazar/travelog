import { connectDB } from '@/lib/mongoose';
import { getPhrasesLanguageName } from './languagePhraseController';
import { getWeatherForecast } from './weatherController';
import City from '@/models/City';
import Country from '@/models/Country';

async function getCityInfo(city) {
  const data = await City.findOne({ city: city }).lean();
  const weather = await getWeatherForecast(city, 1);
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

export async function getCityList() {
  await connectDB();
  const cities = await City.find({});
  const cityArray = [];
  for (const city of cities) {
    cityArray.push(city.city);
  }
  return cityArray;
}
