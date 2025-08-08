import LanguagePhrase from '@/models/LanguagePhrase';
import { connectDB } from '@/lib/mongoose';

export async function getPhrases(languageSlug) {
  await connectDB();
  const languagePhrases = await LanguagePhrase.findOne({
    slug: languageSlug,
  });

  if (!languagePhrases) {
    throw new Error(`Error: language ${languageSlug} not found!`);
  }

  return languagePhrases;
}
