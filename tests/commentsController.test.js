import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { ObjectId } from 'mongodb';

await jest.unstable_mockModule('firebase-admin', async () => ({
  initializeApp: jest.fn(),
  apps: [],
  credential: { cert: jest.fn(() => ({})) },
}));

await jest.unstable_mockModule('@/lib/firebase-admin', async () => ({
  verifyUser: jest.fn(async () => 'mock-uid'),
}));

const mockConnectDB = jest.fn();
await jest.unstable_mockModule('@/lib/mongoose', async () => ({
  connectDB: mockConnectDB,
}));

const mockCityFind = jest.fn();
const mockCityFindOne = jest.fn();
const mockCityUpdateOne = jest.fn();
await jest.unstable_mockModule('@/models/City', async () => ({
  default: {
    find: mockCityFind,
    findOne: mockCityFindOne,
    updateOne: mockCityUpdateOne,
  },
}));

const mockUserFindOne = jest.fn();
await jest.unstable_mockModule('@/models/User', async () => ({
  default: { findOne: mockUserFindOne },
}));

const controller = await import('@/controllers/commentsController.js');

beforeEach(() => {
  jest.clearAllMocks();
});

const userId = '68800783b3c9b076d07197cb';
const mockComment = {
  _id: new ObjectId(),
  content: 'Old comment',
  stars: 3,
  user: userId,
  postTime: new Date(),
  editTime: new Date(),
};

describe('getComments', () => {
  it('returns comments for a city', async () => {
    const cityDoc = {
      city: 'Paris',
      comments: [mockComment],
    };
    const populateMock = jest.fn().mockResolvedValue(cityDoc);

    mockCityFindOne.mockReturnValue({ populate: populateMock });
    const result = await controller.getComments('Paris');

    expect(mockCityFindOne).toHaveBeenCalledWith({ city: 'Paris' });
    expect(result).toEqual([mockComment]);
  });

  it('throws if city not found', async () => {
    const populateMock = jest.fn().mockResolvedValue(null);

    mockCityFindOne.mockReturnValue({ populate: populateMock });
    await expect(controller.getComments('Atlantis')).rejects.toThrow(
      'City not found'
    );
  });
});

describe('addComment', () => {
  it('adds a new comment to city', async () => {
    mockUserFindOne.mockResolvedValue({ uid: 'mock-uid', id: userId });
    mockCityFindOne.mockResolvedValue({ city: 'Paris', comments: [] });
    mockCityUpdateOne.mockResolvedValue({});

    const comment = await controller.addComment(
      'auth',
      'Great place!',
      'Paris',
      5,
      Date.now(),
      Date.now()
    );

    expect(mockUserFindOne).toHaveBeenCalledWith({ uid: 'mock-uid' });
    expect(mockCityUpdateOne).toHaveBeenCalledWith(
      { city: 'Paris' },
      expect.any(Object)
    );
    expect(comment.user.toString()).toBe(userId);
    expect(comment.content).toBe('Great place!');
    expect(comment.stars).toBe(5);
  });
});

describe('deleteComment', () => {
  it('deletes a comment by ID', async () => {
    mockUserFindOne.mockResolvedValue({ uid: 'mock-uid', id: userId });
    mockCityFindOne.mockResolvedValue({
      city: 'Paris',
      comments: [mockComment],
    });
    mockCityUpdateOne.mockResolvedValue({});

    const result = await controller.deleteComment(
      'auth',
      'Paris',
      mockComment._id.toString()
    );

    expect(result[0]._id.toString()).toBe(mockComment._id.toString());
    expect(mockCityUpdateOne).toHaveBeenCalled();
  });

  it('throws if comment not found', async () => {
    mockUserFindOne.mockResolvedValue({ uid: 'mock-uid', id: userId });
    mockCityFindOne.mockResolvedValue({ city: 'Paris', comments: [] });

    await expect(
      controller.deleteComment('auth', 'Paris', 'nonexistentid')
    ).rejects.toThrow('Comment not found');
  });
});

describe('editComment', () => {
  it('edits an existing comment', async () => {
    const updatedContent = 'Updated content';
    const updatedStars = 4;

    mockUserFindOne.mockResolvedValue({ uid: 'mock-uid', id: userId });
    mockCityFindOne.mockResolvedValue({
      city: 'Paris',
      comments: [mockComment],
    });
    mockCityUpdateOne.mockResolvedValue({});

    const result = await controller.editComment(
      'auth',
      mockComment._id.toString(),
      'Paris',
      updatedContent,
      updatedStars,
      Date.now()
    );

    expect(result.content).toBe(updatedContent);
    expect(result.stars).toBe(updatedStars);
    expect(mockCityUpdateOne).toHaveBeenCalled();
  });

  it('throws if comment not found', async () => {
    mockUserFindOne.mockResolvedValue({ uid: 'mock-uid', id: userId });
    mockCityFindOne.mockResolvedValue({ city: 'Paris', comments: [] });

    await expect(
      controller.editComment(
        'auth',
        'nonexistentid',
        'Paris',
        'a',
        1,
        Date.now()
      )
    ).rejects.toThrow('Comment not found');
  });
});
