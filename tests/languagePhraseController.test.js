import { jest } from '@jest/globals';

await jest.unstable_mockModule('@/lib/mongoose', () => ({
  connectDB: jest.fn(),
}));

await jest.unstable_mockModule('@/models/LanguagePhrase', () => ({
  default: class {
    static findOne = jest.fn();
  },
}));

const [
  { connectDB },
  LanguagePhraseModule,
  { getPhrases, getPhrasesLanguageName },
] = await Promise.all([
  import('@/lib/mongoose'),
  import('@/models/LanguagePhrase'),
  import('@/controllers/languagePhraseController.js'),
]);

const LanguagePhrase = LanguagePhraseModule.default;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getPhrases', () => {
  it('returns the language phrases when found', async () => {
    const mockData = { slug: 'english', phrases: ['hello', 'world'] };
    LanguagePhrase.findOne.mockResolvedValueOnce(mockData);

    const result = await getPhrases('english');

    expect(connectDB).toHaveBeenCalledTimes(1);
    expect(LanguagePhrase.findOne).toHaveBeenCalledWith({ slug: 'english' });
    expect(result).toEqual(mockData);
  });

  it('throws an error when the language phrases are not found', async () => {
    LanguagePhrase.findOne.mockResolvedValueOnce(null);

    await expect(getPhrases('french')).rejects.toThrow(
      'Error: language french not found!'
    );

    expect(connectDB).toHaveBeenCalledTimes(1);
    expect(LanguagePhrase.findOne).toHaveBeenCalledWith({ slug: 'french' });
  });
});

describe('getPhrasesLanguageName', () => {
  it('return language phrase based on language name', async () => {
    const mockData = { slug: 'english', phrases: ['hello', 'world'] };
    LanguagePhrase.findOne.mockResolvedValueOnce(mockData);

    const result = await getPhrasesLanguageName('english');

    expect(connectDB).toHaveBeenCalledTimes(1);
    expect(LanguagePhrase.findOne).toHaveBeenCalledWith({
      language: 'english',
    });
    expect(result).toEqual(mockData);
  });

  it('throws an error when the language phrases are not found', async () => {
    LanguagePhrase.findOne.mockResolvedValueOnce(null);

    await expect(getPhrasesLanguageName('french')).rejects.toThrow(
      'Error: language french not found!'
    );

    expect(connectDB).toHaveBeenCalledTimes(1);
    expect(LanguagePhrase.findOne).toHaveBeenCalledWith({ language: 'french' });
  });
});
