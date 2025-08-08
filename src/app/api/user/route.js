import { getUserInfo } from '@/controllers/userController';

// return user data
// authorization header: token
export async function GET(req) {
  const authHeader = req.headers.get('authorization') || '';

  try {
    const user = getUserInfo(authHeader);

    return new Response(JSON.stringify(user), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (err) {
    console.err(err);
    return new Response(
      JSON.stringify({ message: err.message || 'Server error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
