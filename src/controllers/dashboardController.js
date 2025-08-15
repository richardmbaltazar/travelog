import { connectDB } from '@/lib/mongoose';
import { getPhrasesLanguageName } from './languagePhraseController';
import { getCurrentWeather } from './weatherController';
import City from '@/models/City';
import Country from '@/models/Country';

async function getCityInfo(city) {
  const data = await City.findOne({ city }).lean();
  if (!data) {
    throw new Error(`City not found: ${city}`);
  }

  try {
    data.weather = await getCurrentWeather(city);
  } catch {
    data.weather = null;
  }

  const langs = Array.isArray(data.language)
    ? data.language
    : data.language
      ? [data.language]
      : [];
  const phrases = [];
  for (const language of langs) {
    try {
      const curr = await getPhrasesLanguageName(language);
      if (curr) phrases.push(curr);
    } catch {}
  }
  data.languagePhrases = phrases;

  return data;
}

async function getCountryInfo(country) {
  const data = await Country.findOne({ country }).lean();
  return data || {};
}

export async function getAllDestinationInfo(city) {
  await connectDB();

  const cityInfo = await getCityInfo(city);
  const countryInfo = await getCountryInfo(cityInfo.country);

  const template = {
    city,
    date: new Date(),
  };

  return { ...template, ...cityInfo, ...countryInfo };
}
