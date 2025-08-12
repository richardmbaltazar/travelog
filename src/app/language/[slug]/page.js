import LanguageInfoCard from '../page';

export default async function LanguagePage({ params }) {
  const { slug } = params;

  return <LanguageInfoCard slug={slug} />;
}
