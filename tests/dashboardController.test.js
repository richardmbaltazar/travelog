import { jest, describe, it, expect, beforeEach } from '@jest/globals';

const mockConnectDB = jest.fn();
jest.unstable_mockModule('@/lib/mongoose', async () => ({
  connectDB: mockConnectDB,
}));

const mockGetWeatherForecast = jest.fn();
jest.unstable_mockModule('@/controllers/weatherController', async () => ({
  getWeatherForecast: mockGetWeatherForecast,
}));

const mockGetPhrasesLanguageName = jest.fn();
jest.unstable_mockModule(
  '@/controllers/languagePhraseController',
  async () => ({
    getPhrasesLanguageName: mockGetPhrasesLanguageName,
  })
);

const mockCityFindOne = jest.fn();
jest.unstable_mockModule('@/models/City', async () => ({
  default: {
    findOne: mockCityFindOne,
  },
}));

const mockCountryFindOne = jest.fn();
jest.unstable_mockModule('@/models/Country', async () => ({
  default: {
    findOne: mockCountryFindOne,
  },
}));

// Import controller after mocks
const controller = await import('@/controllers/dashboardController.js');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getAllDestinationInfo', () => {
  it('fetches city and country info and enriches with weather and phrases', async () => {
    const mockCity = { city: 'Paris', country: 'France', language: ['French'] };
    const mockCountry = { country: 'France', population: 67000000 };
    const mockWeather = { temp: 25 };
    const mockPhrases = ['Bonjour', 'Merci'];

    mockConnectDB.mockResolvedValueOnce();
    mockCityFindOne.mockReturnValueOnce({
      lean: async () => ({ ...mockCity }),
    });

    mockCountryFindOne.mockReturnValueOnce({
      lean: async () => ({ ...mockCountry }),
    });

    mockGetWeatherForecast.mockResolvedValueOnce(mockWeather);
    mockGetPhrasesLanguageName.mockResolvedValueOnce(mockPhrases);

    const result = await controller.getAllDestinationInfo('Paris');

    expect(mockConnectDB).toHaveBeenCalled();
    expect(mockCityFindOne).toHaveBeenCalledWith({ city: 'Paris' });
    expect(mockCountryFindOne).toHaveBeenCalledWith({ country: 'France' });
    expect(mockGetWeatherForecast).toHaveBeenCalledWith('Paris', 1);
    expect(mockGetPhrasesLanguageName).toHaveBeenCalledWith('French');

    expect(result).toEqual(
      expect.objectContaining({
        city: 'Paris',
        country: 'France',
        weather: mockWeather,
        language: ['French'],
        languagePhrases: [mockPhrases],
        population: 67000000,
      })
    );
  });

  it('handles multiple languages', async () => {
    const mockCity = {
      city: 'Montreal',
      country: 'Canada',
      language: ['English', 'French'],
    };
    const mockCountry = { country: 'Canada', population: 38000000 };
    const mockWeather = { temp: 20 };
    const mockPhrasesEnglish = ['Hello', 'Thanks'];
    const mockPhrasesFrench = ['Bonjour', 'Merci'];

    mockConnectDB.mockResolvedValueOnce();

    mockCityFindOne.mockReturnValueOnce({
      lean: async () => ({ ...mockCity }),
    });
    mockCountryFindOne.mockReturnValueOnce({
      lean: async () => ({ ...mockCountry }),
    });

    mockGetWeatherForecast.mockResolvedValueOnce(mockWeather);
    mockGetPhrasesLanguageName
      .mockResolvedValueOnce(mockPhrasesEnglish)
      .mockResolvedValueOnce(mockPhrasesFrench);

    const result = await controller.getAllDestinationInfo('Montreal');

    expect(result.languagePhrases).toEqual([
      mockPhrasesEnglish,
      mockPhrasesFrench,
    ]);
  });
});
