import { updateUserInfo } from '@/controllers/userController';

// usage: given a uid, update to new email, name, profile picture
// body json: { uid, email?, name?, profilePicture? }
export async function POST(req) {
  const authHeader = req.headers.get('authorization') || '';
  const body = await req.json();

  try {
    updateUserInfo(authHeader, body);
    return new Response(
      JSON.stringify({ message: 'User successfully updated!' }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error(err);
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
