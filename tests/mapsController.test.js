import { jest, describe, it, expect, beforeEach } from '@jest/globals';

const mockFetch = jest.fn();
jest.unstable_mockModule('node-fetch', async () => ({ default: mockFetch }));

const mockConnectDB = jest.fn();
jest.unstable_mockModule('@/lib/mongoose', async () => ({
  connectDB: mockConnectDB,
}));

const mockFindOne = jest.fn();
const mockFindOneAndUpdate = jest.fn();
const mockReplaceOne = jest.fn();
const mockSave = jest.fn();

jest.unstable_mockModule('@/models/GoogleMapsPlace', async () => ({
  default: class {
    constructor({ placeId, place, last_updated = new Date() }) {
      this.placeId = placeId;
      this.place = place;
      this.last_updated = last_updated;
      this.save = mockSave;
    }
    static findOne = mockFindOne;
    static findOneAndUpdate = mockFindOneAndUpdate;
    static replaceOne = mockReplaceOne;
  },
}));

jest.unstable_mockModule('@/lib/firebase-admin', async () => ({
  verifyUser: jest.fn(async () => 'fake-uid'),
}));

const mockMapsPageToken = {
  get: jest.fn(),
  set: jest.fn(),
};
jest.unstable_mockModule('@/lib/TTLcache', async () => ({
  MapsPageToken: mockMapsPageToken,
}));

jest.unstable_mockModule('@/lib/errors', async () => ({
  HTTPError: class extends Error {
    constructor(message, status) {
      super(message);
      this.status = status;
    }
  },
}));

const mapsController = await import('@/controllers/mapsController.js');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('callSearchText', () => {
  it('returns parsed JSON from fetch', async () => {
    const mockResponse = { results: [{ name: 'Place A' }] };
    mockFetch.mockResolvedValueOnce({
      ok: true,
      statusText: 'OK',
      json: async () => mockResponse,
    });
    const result = await mapsController.callSearchText('auth', {
      textQuery: 'Pizza',
    });
    expect(result).toEqual(mockResponse);
  });

  it('throws an error if fetch fails', async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, statusText: 'Bad Request' });
    await expect(
      mapsController.callSearchText('auth', { textQuery: 'Pizza' })
    ).rejects.toThrow('Google Places API error: Bad Request');
  });
});

describe('getPlaceDetails', () => {
  it('returns parsed JSON from fetch', async () => {
    const mockResponse = { name: 'Place A' };
    mockFetch.mockResolvedValueOnce({
      ok: true,
      statusText: 'OK',
      json: async () => mockResponse,
    });
    const result = await mapsController.getPlaceDetails('abc123');
    expect(result).toEqual(mockResponse);
  });
});

describe('getCachedPlaceDetails', () => {
  it('returns cached result if not stale', async () => {
    const cachedPlace = {
      placeId: 'abc',
      place: { name: 'Cached Place' },
      last_updated: new Date(),
    };

    mockFindOne.mockResolvedValue(cachedPlace);

    const result = await mapsController.getCachedPlaceDetails('abc');

    expect(result.place).toEqual({ name: 'Cached Place' });
    expect(mockFindOne).toHaveBeenCalledTimes(2);
  });

  it('fetches and saves if no cache found', async () => {
    const newPlace = { name: 'New Place' };

    mockFindOne.mockResolvedValueOnce(null);

    mockFetch.mockResolvedValueOnce({
      ok: true,
      statusText: 'OK',
      json: async () => newPlace,
    });

    mockFindOneAndUpdate.mockResolvedValueOnce({
      placeId: 'xyz',
      place: newPlace,
      last_updated: new Date(),
    });

    const result = await mapsController.getCachedPlaceDetails('xyz');

    expect(mockFindOneAndUpdate).toHaveBeenCalled();
    expect(result.place).toEqual(newPlace);
  });

  it('fetches and replaces if cache is stale', async () => {
    const staleDate = new Date(Date.now() - 60 * 60 * 24 * 35 * 1000);
    const updatedPlace = { name: 'Updated Place' };

    mockFindOne.mockResolvedValueOnce({
      placeId: 'stale',
      place: { name: 'Old Place' },
      last_updated: staleDate,
    });

    mockFetch.mockResolvedValueOnce({
      ok: true,
      statusText: 'OK',
      json: async () => updatedPlace,
    });

    mockReplaceOne.mockResolvedValueOnce({
      placeId: 'stale',
      place: updatedPlace,
      last_updated: new Date(),
    });

    mockFindOne.mockResolvedValueOnce({
      placeId: 'stale',
      place: updatedPlace,
      last_updated: new Date(),
    });

    const result = await mapsController.getCachedPlaceDetails('stale');

    expect(mockReplaceOne).toHaveBeenCalled();
    expect(result.place).toEqual(updatedPlace);
  });
});

describe('getMultiplePlaceDetails', () => {
  it('fetches multiple places', async () => {
    const placeA = { name: 'Place A' };
    const placeB = { name: 'Place B' };

    mockFindOne.mockResolvedValueOnce(null).mockResolvedValueOnce(null);

    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        statusText: 'OK',
        json: async () => placeA,
      })
      .mockResolvedValueOnce({
        ok: true,
        statusText: 'OK',
        json: async () => placeB,
      });

    mockFindOneAndUpdate
      .mockResolvedValueOnce({ place: placeA })
      .mockResolvedValueOnce({ place: placeB });

    const result = await mapsController.getMultiplePlaceDetails([
      { id: 'a' },
      { id: 'b' },
    ]);

    expect(result).toEqual([
      expect.objectContaining({ place: placeA }),
      expect.objectContaining({ place: placeB }),
    ]);
  });
});

describe('checkPlaceExists', () => {
  it('returns true if place is found in cache', async () => {
    mockFindOne.mockResolvedValueOnce({ placeId: 'cached-place' });

    const result = await mapsController.checkPlaceExists('cached-place');

    expect(result).toBe(true);
    expect(mockFindOne).toHaveBeenCalledWith({ placeId: 'cached-place' });
  });

  it('returns true if fetch succeeds when cache is empty', async () => {
    mockFindOne.mockResolvedValueOnce(null);

    mockFetch.mockResolvedValueOnce({
      ok: true,
      statusText: 'OK',
      json: async () => ({ id: 'api-place' }),
    });

    const result = await mapsController.checkPlaceExists('api-place');

    expect(result).toBe(true);
    expect(mockFetch).toHaveBeenCalled();
  });

  it('returns false if fetch fails when cache is empty', async () => {
    mockFindOne.mockResolvedValueOnce(null);

    mockFetch.mockResolvedValueOnce({
      ok: false,
      statusText: 'Not Found',
      json: async () => ({}),
    });

    const result = await mapsController.checkPlaceExists('missing-place');

    expect(result).toBe(false);
    expect(mockFetch).toHaveBeenCalled();
  });
});
