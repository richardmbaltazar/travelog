import { jest, describe, it, expect, beforeEach } from '@jest/globals';

const mockConnectDB = jest.fn();
await jest.unstable_mockModule('@/lib/mongoose', async () => ({
  connectDB: mockConnectDB,
}));

const mockVerifyUser = jest.fn(async () => 'mock-uid');
await jest.unstable_mockModule('@/lib/firebase-admin', async () => ({
  verifyUser: mockVerifyUser,
}));

const mockUserFindOne = jest.fn();
await jest.unstable_mockModule('@/models/User', async () => ({
  default: class {
    constructor(data) {
      Object.assign(this, data);
      this.save = jest.fn();
    }
    static findOne = mockUserFindOne;
  },
}));

const mockTripFind = jest.fn();
const mockTripFindById = jest.fn();
const mockTripSave = jest.fn();
const mockTripFindByIdAndDelete = jest.fn();
await jest.unstable_mockModule('@/models/Trip', async () => ({
  default: class {
    constructor(data) {
      Object.assign(this, data);
      this.save = mockTripSave;
    }
    static find = mockTripFind;
    static findById = mockTripFindById;
    static findByIdAndDelete = mockTripFindByIdAndDelete;
  },
}));

const mockCheckPlaceExists = jest.fn();
await jest.unstable_mockModule('@/controllers/mapsController', async () => ({
  checkPlaceExists: mockCheckPlaceExists,
}));

const controller = await import('@/controllers/tripsController.js');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getTrips', () => {
  it('returns trips for the user', async () => {
    const mockUser = { id: 'user-id' };
    mockUserFindOne.mockResolvedValueOnce(mockUser);

    const mockTrips = [{ title: 'Trip1' }, { title: 'Trip2' }];
    mockTripFind.mockResolvedValueOnce(mockTrips);

    const trips = await controller.getTrips('auth-header');

    expect(mockVerifyUser).toHaveBeenCalledWith('auth-header');
    expect(mockConnectDB).toHaveBeenCalled();
    expect(mockUserFindOne).toHaveBeenCalledWith({ uid: 'mock-uid' });
    expect(mockTripFind).toHaveBeenCalledWith({ userId: mockUser.id });
    expect(trips).toEqual(mockTrips);
  });

  it('throws if user not found', async () => {
    mockUserFindOne.mockResolvedValueOnce(null);

    await expect(controller.getTrips('auth-header')).rejects.toThrow(
      'User not found'
    );
  });
});

describe('postTrips', () => {
  it('creates a new trip', async () => {
    const mockUser = { id: '507f1f77bcf86cd799439011' };
    mockUserFindOne.mockResolvedValueOnce(mockUser);

    const tripData = {
      title: 'Trip to Paris',
      destination: '507f1f77bcf86cd799439012',
      startDate: '2025-09-01',
      endDate: '2025-09-10',
      planner: [],
      travelerIds: [],
    };

    const result = await controller.postTrips(
      'auth-header',
      tripData.title,
      tripData.destination,
      tripData.startDate,
      tripData.endDate,
      tripData.planner,
      tripData.travelerIds
    );

    expect(mockVerifyUser).toHaveBeenCalledWith('auth-header');
    expect(mockConnectDB).toHaveBeenCalled();
    expect(result.title).toBe(tripData.title);
    expect(result.destination).toBe(tripData.destination);
    expect(result.startDate).toEqual(new Date(tripData.startDate));
    expect(result.endDate).toEqual(new Date(tripData.endDate));
    expect(mockTripSave).toHaveBeenCalled();
  });
});

describe('patchTrip', () => {
  it('updates trip fields when user owns it', async () => {
    const mockUser = { id: '507f1f77bcf86cd799439044' };
    mockUserFindOne.mockResolvedValueOnce(mockUser);

    const tripInstance = {
      userId: '507f1f77bcf86cd799439044',
      title: 'Old Title',
      destination: '507f1f77bcf86cd799439055',
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-01-10'),
      planner: [],
      travelerIds: [],
      save: jest.fn(),
    };

    mockTripFindById.mockResolvedValueOnce(tripInstance);

    const updatedData = {
      title: 'New Title',
      destination: '507f1f77bcf86cd799439066',
      startDate: '2025-02-01',
      endDate: '2025-02-05',
      planner: [{ placeId: 'place-123' }],
      travelerIds: ['t1', 't2'],
    };

    const result = await controller.patchTrip(
      'auth-header',
      'trip-id',
      updatedData.title,
      updatedData.destination,
      updatedData.startDate,
      updatedData.endDate,
      updatedData.planner,
      updatedData.travelerIds
    );

    expect(result.title).toBe(updatedData.title);
    expect(result.destination.toString()).toBe(updatedData.destination);
    expect(result.startDate).toEqual(new Date(updatedData.startDate));
    expect(result.endDate).toEqual(new Date(updatedData.endDate));
    expect(result.planner).toEqual(updatedData.planner);
    expect(result.travelerIds).toEqual(updatedData.travelerIds);
    expect(tripInstance.save).toHaveBeenCalled();
  });

  it('throws if user not found', async () => {
    mockUserFindOne.mockResolvedValueOnce(null);

    await expect(
      controller.patchTrip('auth-header', 'trip-id')
    ).rejects.toThrow('User not found');
  });

  it('throws if trip not found', async () => {
    mockUserFindOne.mockResolvedValueOnce({ id: 'user-id' });
    mockTripFindById.mockResolvedValueOnce(null);

    await expect(
      controller.patchTrip('auth-header', 'trip-id')
    ).rejects.toThrow('Trip not found');
  });

  it('throws if trip belongs to different user', async () => {
    mockUserFindOne.mockResolvedValueOnce({ id: 'user-1' });
    mockTripFindById.mockResolvedValueOnce({
      userId: 'user-2',
      save: jest.fn(),
    });

    await expect(
      controller.patchTrip('auth-header', 'trip-id', 'New Title')
    ).rejects.toThrow('This trip does not belong to this user!');
  });
});

describe('putPlanner', () => {
  it('adds a new place to trip planner', async () => {
    const mockUser = { id: 'user-id' };
    mockUserFindOne.mockResolvedValueOnce(mockUser);

    const tripInstance = { userId: 'user-id', planner: [], save: jest.fn() };
    mockTripFindById.mockResolvedValueOnce(tripInstance);

    mockCheckPlaceExists.mockResolvedValueOnce(true);

    const result = await controller.putPlanner(
      'auth-header',
      'trip-id',
      'place-1'
    );

    expect(result.planner).toHaveLength(1);
    expect(tripInstance.save).toHaveBeenCalled();
  });

  it('throws if place invalid', async () => {
    const mockUser = { id: 'user-id' };
    mockUserFindOne.mockResolvedValueOnce(mockUser);
    mockTripFindById.mockResolvedValueOnce({
      userId: 'user-id',
      planner: [],
      save: jest.fn(),
    });

    mockCheckPlaceExists.mockResolvedValueOnce(false);

    await expect(
      controller.putPlanner('auth-header', 'trip-id', 'place-1')
    ).rejects.toThrow('Invalid placeId');
  });

  it('throws if user not found', async () => {
    mockUserFindOne.mockResolvedValueOnce(null);

    await expect(
      controller.putPlanner('auth-header', 'trip-id', 'place-1')
    ).rejects.toThrow('User not found');
  });

  it('throws if trip not found', async () => {
    mockUserFindOne.mockResolvedValueOnce({ id: 'user-id' });
    mockTripFindById.mockResolvedValueOnce(null);

    await expect(
      controller.putPlanner('auth-header', 'trip-id', 'place-1')
    ).rejects.toThrow('Trip not found');
  });

  it('throws if trip belongs to another user', async () => {
    mockUserFindOne.mockResolvedValueOnce({ id: 'user-1' });
    mockTripFindById.mockResolvedValueOnce({ userId: 'user-2' });

    await expect(
      controller.putPlanner('auth-header', 'trip-id', 'place-1')
    ).rejects.toThrow('This trip does not belong to the user');
  });
});

describe('deleteTrip', () => {
  it('deletes a trip', async () => {
    const mockUser = { id: 'user-id' };
    mockUserFindOne.mockResolvedValueOnce(mockUser);

    const tripInstance = { userId: 'user-id' };
    mockTripFindById.mockResolvedValueOnce(tripInstance);
    mockTripFindByIdAndDelete.mockResolvedValueOnce(tripInstance);

    const result = await controller.deleteTrip('auth-header', 'trip-id');
    expect(result).toEqual(tripInstance);
  });

  it('throws if trip not found', async () => {
    const mockUser = { id: 'user-id' };
    mockUserFindOne.mockResolvedValueOnce(mockUser);
    mockTripFindById.mockResolvedValueOnce(null);

    await expect(
      controller.deleteTrip('auth-header', 'trip-id')
    ).rejects.toThrow('Trip not found');
  });

  it('throws if user not found', async () => {
    mockUserFindOne.mockResolvedValueOnce(null);

    await expect(
      controller.deleteTrip('auth-header', 'trip-id')
    ).rejects.toThrow('User not found');
  });

  it('throws if trip belongs to another user', async () => {
    mockUserFindOne.mockResolvedValueOnce({ id: 'user-1' });
    mockTripFindById.mockResolvedValueOnce({ userId: 'user-2' });

    await expect(
      controller.deleteTrip('auth-header', 'trip-id')
    ).rejects.toThrow('This trip does not belong to the user');
  });
});
