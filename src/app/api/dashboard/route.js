export const runtime = 'nodejs';

import { connectDB } from '@/lib/mongoose';
import LanguagePhrase from '@/models/LanguagePhrase';
import City from '@/models/City';
import Country from '@/models/Country';
import EmergencyInfo from '@/models/EmergencyInfo';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get('city') || '';
  const city = decodeURIComponent(raw);

  if (!city) {
    return Response.json({ error: 'Missing City Parameter' }, { status: 400 });
  }

  try {
    await connectDB();

    const cityData = await City.findOne({ city });
    if (!cityData) {
      return Response.json({ error: 'City Not Found' }, { status: 404 });
    }

    const [countryData, emergencyData, languageData] = await Promise.all([
      Country.findOne({ country: cityData.country }),
      EmergencyInfo.findOne({ country: cityData.country }),
      LanguagePhrase.findOne({
        slug: (cityData.language?.[0] || '').toLowerCase(),
      }),
    ]);

    //include image & summary from City
    return new Response(
      JSON.stringify({
        city: cityData.city,
        country: cityData.country,
        image: cityData.image || null,
        summary: cityData.summary || null,
        timeZone: cityData.timeZone || null,

        documentation: countryData?.documents || [],
        currency: countryData?.currency || null,
        electrical: countryData?.internet?.powerPlugType || null,
        emergencyInfo: emergencyData || null,
        language: languageData || null,
        tips: countryData?.tips || [],
        flag: countryData?.flag || '',
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('Error fetching data:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
