import admin from '@/lib/firebase-admin';
import connectDB from '@/app/lib/mongodb';
import User from '@/models/User';

// after sign-up, add user to mongodb
// use firebase JWT auth

export async function POST(req) {
  const authHeader = req.headers.get('authorization') || '';
  const idToken = authHeader.replace('Bearer', '');

  try {
    const decoded = await admin.auth().verifyIdToken(idToken);
    await connectDB();

    const existing = await User.findOne({ uid: decoded.uid });
    if (existing) {
      return new Response(JSON.stringify({ message: 'User already exists' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const fbUser = await admin.auth().getUser(decoded.uid);

    const user = new User({
      uid: fbUser.uid,
      email: fbUser.email,
      name: fbUser.displayName,
      profilePicture: fbUser.photoURL,
    });

    await user.save();
    return new Response(JSON.stringify({ message: 'User synced to MongoDB' }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ error: 'Failed to sync user' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
