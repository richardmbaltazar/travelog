import { jest, describe, it, expect, beforeEach } from '@jest/globals';

const mockConnectDB = jest.fn();
await jest.unstable_mockModule('@/lib/mongoose', async () => ({
  connectDB: mockConnectDB,
}));

const mockGetUser = jest.fn();
const mockVerifyUser = jest.fn(async () => 'mock-uid');
const mockGetFirebaseAdmin = jest.fn(() => ({
  auth: () => ({ getUser: mockGetUser }),
}));
await jest.unstable_mockModule('@/lib/firebase-admin', async () => ({
  default: { auth: () => ({ getUser: mockGetUser }) },
  verifyUser: mockVerifyUser,
  getFirebaseAdmin: mockGetFirebaseAdmin,
}));

const mockUserFindOne = jest.fn();
const mockUserSave = jest.fn();
await jest.unstable_mockModule('@/models/User', async () => ({
  default: class {
    constructor(data) {
      Object.assign(this, data);
      this.save = mockUserSave;
    }
    static findOne = mockUserFindOne;
  },
}));

const controller = await import('@/controllers/userController.js');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('getUserInfo', () => {
  it('returns user if found', async () => {
    const mockUser = { uid: 'mock-uid', name: 'Test User' };
    mockUserFindOne.mockResolvedValueOnce(mockUser);

    const result = await controller.getUserInfo('auth-header');

    expect(mockVerifyUser).toHaveBeenCalledWith('auth-header');
    expect(mockConnectDB).toHaveBeenCalled();
    expect(mockUserFindOne).toHaveBeenCalledWith({ uid: 'mock-uid' });
    expect(result).toEqual(mockUser);
  });

  it('throws error if user not found', async () => {
    mockUserFindOne.mockResolvedValueOnce(null);

    await expect(controller.getUserInfo('auth-header')).rejects.toThrow(
      'User not found!'
    );
  });
});

describe('updateUserInfo', () => {
  it('updates user fields and saves', async () => {
    const userInstance = {
      uid: 'mock-uid',
      email: 'old@example.com',
      name: 'Old Name',
      profilePicture: 'old.png',
      save: mockUserSave,
    };
    mockUserFindOne.mockResolvedValueOnce(userInstance);

    await controller.updateUserInfo('auth-header', {
      email: 'new@example.com',
      name: 'New Name',
      profilePicture: 'new.png',
    });

    expect(userInstance.email).toBe('new@example.com');
    expect(userInstance.name).toBe('New Name');
    expect(userInstance.profilePicture).toBe('new.png');
    expect(mockUserSave).toHaveBeenCalled();
  });

  it('throws if user not found', async () => {
    mockUserFindOne.mockResolvedValueOnce(null);

    await expect(
      controller.updateUserInfo('auth-header', { name: 'Test' })
    ).rejects.toThrow('Failed to find user!');
  });
});

describe('syncUserInfo', () => {
  it('does nothing if user already exists', async () => {
    mockUserFindOne.mockResolvedValueOnce({ uid: 'mock-uid' });

    const result = await controller.syncUserInfo('auth-header');

    expect(mockVerifyUser).toHaveBeenCalledWith('auth-header');
    expect(mockConnectDB).toHaveBeenCalled();
    expect(result).toBeUndefined();
    expect(mockGetUser).not.toHaveBeenCalled();
  });

  it('creates new user if missing and found on firebase', async () => {
    mockUserFindOne.mockResolvedValueOnce(null);

    mockGetUser.mockResolvedValueOnce({
      uid: 'mock-uid',
      email: 'test@example.com',
      displayName: 'Test User',
      photoURL: 'pic.png',
    });

    await controller.syncUserInfo('auth-header');

    expect(mockVerifyUser).toHaveBeenCalledWith('auth-header');
    expect(mockConnectDB).toHaveBeenCalled();
    expect(mockGetUser).toHaveBeenCalledWith('mock-uid');
    expect(mockUserSave).toHaveBeenCalled();
  });

  it('throws if user missing on firebase', async () => {
    mockUserFindOne.mockResolvedValueOnce(null);

    mockGetUser.mockResolvedValueOnce(null);

    await expect(controller.syncUserInfo('auth-header')).rejects.toThrow(
      'Could not find user on firebase'
    );
  });
});
