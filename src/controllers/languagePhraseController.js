import LanguagePhrase from '@/models/LanguagePhrase';
import { connectDB } from '@/lib/mongoose';

const toSlug = (s = '') =>
  String(s)
    .trim()
    .toLowerCase()
    .replace(/\((.*?)\)/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z-]/g, '');

const LANG_ALIASES = {
  'mandarin-chinese': 'mandarin',
  'cantonese-chinese': 'cantonese',
  'taiwanese-mandarin': 'mandarin',
  'english-us': 'english',
  'english-uk': 'english',
};

function canonSlugFromName(name = '') {
  const raw = toSlug(name);
  return LANG_ALIASES[raw] || raw;
}

export async function getPhrases(languageSlug) {
  await connectDB();
  const slug = canonSlugFromName(languageSlug);
  const doc = await LanguagePhrase.findOne({ slug }).lean();
  return doc || null;
}

export async function getPhrasesLanguageName(language) {
  await connectDB();

  let doc = await LanguagePhrase.findOne({ language }).lean();
  if (doc) return doc;

  const slug = canonSlugFromName(language);
  doc = await LanguagePhrase.findOne({ slug }).lean();
  if (doc) return doc;

  const rx = new RegExp(`^${language.split(/\s+/)[0]}`, 'i');
  doc = await LanguagePhrase.findOne({
    $or: [{ language: rx }, { slug: rx }],
  }).lean();

  return doc || null;
}
