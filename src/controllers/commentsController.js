/**
 * /src/controllers/commentsController.js
 *
 * This file contains the logic for operating comments related to a specific city.
 */

// Import necessary modules
import { connectDB } from '@/lib/mongoose';
import City from '@/models/City';
import User from '@/models/User';

await connectDB();

/**
 * Fetch comments for a specific city.
 * @param {string} city - The name of the city to fetch comments for.
 * @returns {Promise<Array>} - A promise that resolves to an array of comments.
 */
export async function getComments(city) {
  const cityData = await City.find({ city: city });
  if (!cityData) {
    throw new Error('City not found');
  }
  return cityData[0].comments || [];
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
  const uid = await verifyUser(authHeader);
  const user = await User.findOne({ uid: uid });
  if (!user) throw new Error('User not found!');

  const cityData = await City.findOne({ city: city });
  if (!cityData) {
    throw new Error('City not found');
  }

  const comment = {
    content: content,
    stars: stars,
    user: uid,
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
  // Check if the user is authenticated
  const uid = await verifyUser(authHeader);

  const user = await User.findOne({ uid: uid });

  if (!user) throw new Error('User not found!');

  const cityData = await City.find({ city: city });
  if (!cityData) {
    throw new Error('City not found');
  }

  const comments = cityData[0].comments;
  const commentIndex = comments.findIndex(
    (c) => c._id.toString() === commentId
  );

  if (commentIndex === -1) {
    throw new Error('Comment not found');
  }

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
  // Check if the user is authenticated
  const uid = await verifyUser(authHeader);

  const user = await User.findOne({ uid: uid });

  if (!user) throw new Error('User not found!');

  const cityData = await City.find({ city: city });
  if (!cityData) {
    throw new Error('City not found');
  }
  const comments = cityData[0].comments;
  const commentIndex = comments.findIndex(
    (c) => c._id.toString() === commentId
  );
  if (commentIndex === -1) {
    throw new Error('Comment not found');
  }
  const comment = comments[commentIndex];
  comment.content = content || comment.content;
  comment.stars = stars || comment.stars;
  comment.editTime = new Date(editTime) || comment.editTime;
  comments[commentIndex] = comment;
  await City.updateOne({ city }, { $set: { comments: comments } });
  return comment;
}
