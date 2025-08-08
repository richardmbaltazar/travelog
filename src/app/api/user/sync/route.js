import { syncUserInfo } from '@/controllers/userController';

// after sign-up, add user to mongodb
// use firebase JWT auth

export async function POST(req) {
  const authHeader = req.headers.get('authorization') || '';

  try {
    syncUserInfo(authHeader);
    return new Response(
      JSON.stringify({ message: 'User successfully synced!' }),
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
