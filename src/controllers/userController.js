import { getFirebaseAdmin, verifyUser } from '@/lib/firebase-admin';
import { connectDB } from '@/lib/mongoose';
import User from '@/models/User';

export async function getUserInfo(authHeader) {
  const uid = await verifyUser(authHeader);

  await connectDB();
  const user = await User.findOne({ uid: uid });

  if (!user) throw new Error('User not found!');

  return user;
}

export async function updateUserInfo(authHeader, body) {
  const { email, name, profilePicture } = body;
  const uid = await verifyUser(authHeader);

  await connectDB();
  const user = await User.findOne({ uid: uid });

  if (!user) throw new Error('Failed to find user!');

  if (email) user.email = email;
  if (name) user.name = name;
  if (profilePicture) user.profilePicture = profilePicture;

  await user.save();

  return;
}

export async function syncUserInfo(authHeader) {
  const uid = await verifyUser(authHeader);

  await connectDB();

  const existing = await User.findOne({ uid: uid });
  if (existing) return;

  const fbUser = await getFirebaseAdmin().auth().getUser(uid);

  if (!fbUser) throw new Error('Could not find user on firebase');

  const user = new User({
    uid: fbUser.uid,
    email: fbUser.email,
    name: fbUser.displayName,
    profilePicture: fbUser.photoURL,
  });

  await user.save();
  return;
}
