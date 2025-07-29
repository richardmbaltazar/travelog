import {connectDB} from "@/app/lib/mongoose";
import LanguagePhrase from "@/app/models/LanguagePhrase";
import { getCurrentWeather } from "../weather/[city]/current/weather";

export async function GET(request){
    const {searchParams} = new URL(request.url);
    const city = searchParams.get("city");

    if(!city){
        return Response.json(
        {error: "Missing City Parameter"},
        {status: 400}
        );
    }

    try{
        const db = await connectDB();

        // Fetch city data
        const cityData = await db.collection("cities").findOne({city});
        if(!cityData){
            return Response.json(
                {error: "City Not Found"},
                {status: 404}
            );
        }

        //Fetch all beforeYouGo info card content
        const [
            countryName,
            documentData,
            languagePhrases,
            currencyData,
            electricalData,
            weatherData
        ] = await Promise.all([
            db.collection("documentation").findOne({country: cityData.country}),
            LanguagePhrase.findOne({slug: cityData.language[0].toLowerCase()}),
            db.collection("currency").findOne({city}),
            db.collection("electrical").findOne({city}),
            db.collection("weather").findOne({city})
        ]);

        const BeforeYouGoData = {
            city: cityData.city,
            country: cityData.country, 
            documentation: countryDoc?.content || null, 
            currency: currencyData,
            language: languageData,
            electrical: electricalData,
            weather: weatherData
        }

<<<<<<< HEAD
<<<<<<< HEAD
        // Fetch weather data
        let Weather = {};
        try {
            const { data } = await getCurrentWeather(city);
            Weather = {
                temp_c: data['current']['temp_c'],
                temp_f: data['current']['temp_f'],
                condition: data['current']['condition']['text']
            }
        } catch ( error ) {
            return Response.json( error, { status: error.status } )
        }
        
        // Fetch language data
        const Language = LanguagePhrase.findOne({slug: cityData.language[0]
            .toLowerCase()})

        // const PlacesToVisit

        // const FoodRecs

=======
>>>>>>> parent of 3ebec9a (feat: editing fields of data to be queried)
=======
>>>>>>> parent of 3ebec9a (feat: editing fields of data to be queried)

        return new Response(JSON.stringify({ safety, health, weather }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });

    }catch(err){
        console.error("Error fetching data:", err);
        return new Response(
        JSON.stringify({ error: "Internal server error" }),
        {
            status: 500,
            headers: { "Content-Type": "application/json" },
        }
        );
    }
}
