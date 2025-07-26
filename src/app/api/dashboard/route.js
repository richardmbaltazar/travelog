import {connectDB} from "@/app/lib/mongoose";
import LanguagePhrase from "@/app/models/LanguagePhrase";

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
