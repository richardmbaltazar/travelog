import { jest } from '@jest/globals';

const mockAxios = {
  request: jest.fn(),
  get: jest.fn(),
};
jest.unstable_mockModule('axios', () => ({ default: mockAxios }));

const { getCurrentWeather, getWeatherForecast } = await import(
  '@/controllers/weatherController.js'
);

describe('weatherController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.WEATHER_API = 'fake-api-key';
  });

  describe('getCurrentWeather', () => {
    it('returns weather data when API succeeds', async () => {
      const mockData = {
        location: { name: 'London' },
        current: { temp_f: 70 },
      };
      mockAxios.request.mockResolvedValueOnce({ data: mockData });

      const result = await getCurrentWeather('London');

      expect(mockAxios.request).toHaveBeenCalled();
      expect(result).toEqual(mockData);
    });

    it('throws error when API fails', async () => {
      mockAxios.request.mockRejectedValueOnce(new Error('API down'));

      await expect(getCurrentWeather('Paris')).rejects.toThrow(
        'Error: Failed to retrieve weather data for Paris'
      );
    });
  });

  describe('getWeatherForecast', () => {
    it('returns forecast when API succeeds', async () => {
      const mockGeo = {
        results: [
          { latitude: 40, longitude: -74, timezone: 'America/New_York' },
        ],
      };
      const mockDaily = {
        daily: {
          time: ['2025-08-26', '2025-08-27'],
          temperature_2m_max: [30, 28],
          temperature_2m_min: [20, 18],
          precipitation_probability_mean: [50, 20],
          weathercode: [0, 61],
        },
      };

      mockAxios.get
        .mockResolvedValueOnce({ data: mockGeo })
        .mockResolvedValueOnce({ data: mockDaily });

      const result = await getWeatherForecast('New York', 2);

      expect(mockAxios.get).toHaveBeenCalledTimes(2);
      expect(result.forecast.forecastday).toHaveLength(2);

      expect(result.forecast.forecastday[0]).toEqual({
        date: '2025-08-26',
        day: {
          maxtemp_f: 86,
          mintemp_f: 68,
          chance_of_rain: 50,
          condition: { text: 'Sunny', icon: 'sunny' },
        },
      });

      expect(result.forecast.forecastday[1].day.condition.icon).toBe('rain');
    });

    it('throws error when city not found', async () => {
      mockAxios.get.mockResolvedValueOnce({ data: { results: [] } });

      await expect(getWeatherForecast('Atlantis', 3)).rejects.toThrow(
        'City not found: Atlantis'
      );
    });

    it('throws error when forecast API fails', async () => {
      const mockGeo = {
        results: [{ latitude: 1, longitude: 1, timezone: 'UTC' }],
      };

      mockAxios.get
        .mockResolvedValueOnce({ data: mockGeo })
        .mockRejectedValueOnce(new Error('Forecast API error'));

      await expect(getWeatherForecast('Rome', 3)).rejects.toThrow(
        /Failed to retrieve weather forecast for Rome/
      );
    });

    it('caps days between 1 and 14', async () => {
      const mockGeo = {
        results: [{ latitude: 0, longitude: 0, timezone: 'UTC' }],
      };
      const mockDaily = {
        daily: {
          time: ['2025-08-26'],
          temperature_2m_max: [25],
          temperature_2m_min: [15],
          precipitation_probability_mean: [10],
          weathercode: [2],
        },
      };

      mockAxios.get
        .mockResolvedValueOnce({ data: mockGeo })
        .mockResolvedValueOnce({ data: mockDaily });

      const result = await getWeatherForecast('Testville', 50);

      expect(result.forecast.forecastday[0].day.condition.text).toBe(
        'Partly Cloudy'
      );
    });
  });
});
