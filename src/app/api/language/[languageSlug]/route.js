import { getPhrasesLanguageName } from '@/controllers/languagePhraseController';

// mongoimport --uri="mongodb+srv://user:password@travelog.lvtfrkj.mongodb.net/travelog?retryWrites=true&w=majority&appName=travelog" --collection=cities --file=cities.json --jsonArray

// returns language phrases
// ex. /language/fr
export async function GET(_req, { params }) {
  const raw = typeof params?.then === 'function' ? await params : (params || {});
  const languageSlug = raw.languageSlug;

  try {
    const doc = await getPhrasesLanguageName(languageSlug);

    const phrases =
      doc?.phrases && typeof doc.phrases === 'object'
        ? doc.phrases
        : {
            essentials: doc?.essentials || [],
            customs: doc?.customs || [],
            transport: doc?.transport || [],
            accommodations: doc?.accommodations || doc?.accommodation || [],
            dining: doc?.dining || [],
            shopping: doc?.shopping || [],
          };

    return new Response(
      JSON.stringify({
        language: doc?.language ?? languageSlug,
        slug: doc?.slug ?? languageSlug,
        phrases,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ message: String(err?.message || 'Server error') }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}