/**
 * /src/controllers/commentsController.js
 *
 * This file contains the logic for operating comments related to a specific city.
 */

// Import necessary modules
import { HTTPError } from '@/lib/errors';
import { connectDB } from '@/lib/mongoose';
import City from '@/models/City';
import User from '@/models/User';
import { ObjectId } from 'mongodb';
import { verifyUser } from '@/lib/firebase-admin';

/**
 * Fetch comments for a specific city.
 * @param {string} city - The name of the city to fetch comments for.
 * @returns {Promise<Array>} - A promise that resolves to an array of comments.
 */
export async function getComments(city) {
  await connectDB();
  const cityData = await City.findOne({ city: city }).populate(
    'comments.user',
    ['uid', 'name', 'profilePicture']
  );
  if (!cityData) throw new HTTPError('City not found', 404);
  return cityData.comments || [];
}

/**
 * Add a new comment to a specific city.
 * @param {string} city - The name of the city to add a comment to.
 * @param {string} city - The name of the city where the comment exists.
 * @param {string} content - The new content of the comment.
 * @param {number} stars - The new star rating for the comment.
 *
 * @returns {Promise<Object>} - A promise that resolves to the updated city data.
 */
export async function addComment(
  authHeader,
  content,
  city,
  stars,
  postTime,
  editTime
) {
  await connectDB();
  const uid = await verifyUser(authHeader);
  const user = await User.findOne({ uid: uid });
  if (!user) throw new HTTPError('User not found!', 404);

  const cityData = await City.findOne({ city: city });
  if (!cityData) throw new HTTPError('City not found', 404);

  const comment = {
    content: content,
    stars: stars,
    user: ObjectId.createFromHexString(user.id),
    postTime: new Date(postTime),
    editTime: new Date(editTime),
  };

  await City.updateOne({ city }, { $push: { comments: comment } });
  return comment;
}

/** * Delete a comment from a specific city.
 * @param {string} city - The name of the city to delete a comment from.
 * @param {string} commentId - The ID of the comment to delete.
 * @returns {Promise<string>} - A promise that resolves to a success message.
 */
export async function deleteComment(authHeader, city, commentId) {
  await connectDB();
  // Check if the user is authenticated
  const uid = await verifyUser(authHeader);
  const user = await User.findOne({ uid: uid });

  if (!user) throw new HTTPError('User not found!', 404);

  const cityData = await City.findOne({ city: city });
  if (!cityData) throw new HTTPError('City not found', 404);

  const comments = cityData.comments;
  const commentIndex = comments.findIndex(
    (c) => c._id.toString() === commentId
  );

  if (commentIndex === -1) throw new HTTPError('Comment not found', 404);
  if (comments[commentIndex]?.user != user.id)
    throw new HTTPError(
      'Trying to edit comment that does not belong to user!',
      401
    );

  const comment = comments.splice(commentIndex, 1);
  await City.updateOne({ city }, { $set: { comments: comments } });

  return comment;
}

/**
 * Edit an existing comment for a specific city.
 * @param {string} commentId - The ID of the comment to edit.
 * @param {string} city - The name of the city where the comment exists.
 * @param {string} content - The new content of the comment.
 * @param {number} stars - The new star rating for the comment.
 * @param {Date} editTime - The time when the comment was edited.
 * @returns {Promise<string>} - A promise that resolves to a success message.
 */
export async function editComment(
  authHeader,
  commentId,
  city,
  content,
  stars,
  editTime
) {
  await connectDB();
  // Check if the user is authenticated
  const uid = await verifyUser(authHeader);

  const user = await User.findOne({ uid: uid });

  if (!user) throw new HTTPError('User not found!', 404);

  const cityData = await City.findOne({ city: city });
  if (!cityData) throw new HTTPError('City not found', 404);

  const comments = cityData.comments;
  const commentIndex = comments.findIndex(
    (c) => c._id.toString() === commentId
  );
  if (commentIndex === -1) throw new HTTPError('Comment not found', 400);

  const comment = comments[commentIndex];
  if (comment?.user != user.id)
    throw new HTTPError(
      'Trying to edit comment that does not belong to user!',
      401
    );

  comment.content = content || comment.content;
  comment.stars = stars || comment.stars;
  comment.editTime = new Date(editTime) || comment.editTime;
  comments[commentIndex] = comment;
  await City.updateOne({ city }, { $set: { comments: comments } });
  return comment;
}
