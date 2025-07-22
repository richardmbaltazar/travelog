import LanguagePhrase from "@/app/models/LanguagePhrase";
import { connectDB } from "@/app/lib/mongoose";

// mongoimport --uri="mongodb+srv://user:password@travelog.lvtfrkj.mongodb.net/travelog?retryWrites=true&w=majority&appName=travelog" --collection=cities --file=cities.json --jsonArray

// returns language phrases
// ex. /language/fr
export async function GET(request, { params }) {
  await connectDB();

  const { languageSlug } = await params;

  const languagePhrases = await LanguagePhrase.findOne({
    slug: languageSlug,
  });
  if (!languagePhrases)
    return new Response(JSON.stringify({ message: "Invalid language code" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });

  return new Response(JSON.stringify({ phrases: languagePhrases }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
    },
  });
}
