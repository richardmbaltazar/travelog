import { getPhrases } from "@/controllers/languagePhraseController";

// mongoimport --uri="mongodb+srv://user:password@travelog.lvtfrkj.mongodb.net/travelog?retryWrites=true&w=majority&appName=travelog" --collection=cities --file=cities.json --jsonArray

// returns language phrases
// ex. /language/fr
export async function GET(request, { params }) {
  const { languageSlug } = await params;

  try {
    const languagePhrases = getPhrases(languageSlug);
    return new Response(JSON.stringify({ phrases: languagePhrases }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ message: err.message || "Server error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}
